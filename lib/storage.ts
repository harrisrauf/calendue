/**
 * Storage Abstraction
 *
 * Data is persisted in two places:
 * - A JSON file in the app data directory (Tauri desktop builds).
 * - localStorage, which is where existing data lives and stays as a live
 *   mirror so a crash or a hard exit can never lose the newest edit.
 *
 * On load, the newer of the two copies wins. Existing localStorage data is
 * migrated to the file automatically and is never deleted. Unreadable data
 * files are preserved (`<file>.corrupt-<timestamp>`) and never overwritten
 * with defaults.
 *
 * Development builds use `data.dev.json` so a dev run can never read or
 * overwrite the production `data.json`.
 */

import { isTauri } from '@tauri-apps/api/core';
import { AppData, EventItem, MonthlyEventItem, defaultData, APP_DATA_KEY } from '../types';
import { formatDateKey } from './date';

const FILE = import.meta.env?.DEV ? 'data.dev.json' : 'data.json';
const CORRUPT_PREFIX = `${FILE}.corrupt-`;
const SAVE_DEBOUNCE_MS = 250;

type FsModule = typeof import('@tauri-apps/plugin-fs');

let fsModule: FsModule | null = null;

async function getFs(): Promise<FsModule | null> {
  if (!isTauri()) return null;
  if (!fsModule) {
    try {
      fsModule = await import('@tauri-apps/plugin-fs');
    } catch (e) {
      console.error('Failed to load the fs plugin:', e);
      return null;
    }
  }
  return fsModule;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

/**
 * Normalizes any parsed payload into a complete AppData object.
 * Returns null when the payload is not an object at all.
 */
function migrateData(parsed: unknown): AppData | null {
  if (!isRecord(parsed)) return null;
  const raw = parsed as Partial<AppData>;

  const events: Record<string, EventItem[]> = {};
  if (isRecord(parsed.events)) {
    for (const [key, value] of Object.entries(parsed.events)) {
      if (Array.isArray(value)) events[key] = value as EventItem[];
      else if (isRecord(value)) events[key] = [value as unknown as EventItem];
    }
  }

  const monthlyEvents = asArray<MonthlyEventItem>(parsed.monthlyEvents).map(m => ({
    ...m,
    exceptions: Array.isArray(m.exceptions) ? m.exceptions : [],
  }));

  return {
    ...defaultData,
    ...raw,
    version: defaultData.version,
    lastModified: typeof raw.lastModified === 'string' ? raw.lastModified : defaultData.lastModified,
    events,
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    noteFiles: asArray(raw.noteFiles),
    monthlyEvents,
    dailyTasks: asArray(raw.dailyTasks),
    dailyTaskLogs: asArray(raw.dailyTaskLogs),
    todoDayTasks: asArray(raw.todoDayTasks),
    projects: asArray(raw.projects),
    sidebarWidth: typeof raw.sidebarWidth === 'number' && raw.sidebarWidth > 0
      ? raw.sidebarWidth
      : defaultData.sidebarWidth,
    sync: isRecord(raw.sync)
      ? {
          enabled: raw.sync.enabled === true,
          serverUrl: typeof raw.sync.serverUrl === 'string' ? raw.sync.serverUrl : '',
          username: typeof raw.sync.username === 'string' ? raw.sync.username : '',
        }
      : defaultData.sync,
  };
}

function parseData(text: string): AppData | null {
  try {
    return migrateData(JSON.parse(text));
  } catch {
    return null;
  }
}

function readLocal(): AppData | null {
  try {
    const stored = localStorage.getItem(APP_DATA_KEY);
    if (!stored) return null;
    return parseData(stored);
  } catch (e) {
    console.warn('Could not read the localStorage copy:', e);
    return null;
  }
}

function writeLocal(data: AppData) {
  try {
    localStorage.setItem(APP_DATA_KEY, JSON.stringify(data));
  } catch (e) {
    // The file remains authoritative if the mirror is unavailable.
    console.warn('Could not update the localStorage mirror:', e);
  }
}

function pickNewer(local: AppData, file: AppData): AppData {
  const localTime = local.lastModified || '';
  const fileTime = file.lastModified || '';
  if (!fileTime) return local;
  if (!localTime) return file;
  return fileTime >= localTime ? file : local;
}

function buildPayload(data: AppData): AppData {
  const cutoff = formatDateKey(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));
  return {
    ...data,
    lastModified: new Date().toISOString(),
    dailyTaskLogs: (data.dailyTaskLogs || []).filter(log => log.date >= cutoff),
  };
}

function isNotFoundError(e: unknown): boolean {
  const message = e instanceof Error ? e.message : String(e);
  return /no such file|not found|does not exist|os error 2|entity not found/i.test(message);
}

export async function loadData(): Promise<AppData> {
  const local = readLocal();
  const fs = await getFs();

  let file: AppData | null = null;
  let fileText: string | null = null;

  if (fs) {
    try {
      fileText = await fs.readTextFile(FILE, { baseDir: fs.BaseDirectory.AppData });
    } catch (e) {
      if (!isNotFoundError(e)) {
        fileWritesBlocked = true;
        console.error('Could not read the saved data file; skipping file writes to avoid overwriting it:', e);
      }
    }

    if (fileText !== null) {
      file = parseData(fileText);
      if (!file) {
        corruptFileText = fileText;
        console.error(`The saved data file is not valid JSON; it will be preserved as ${CORRUPT_PREFIX}<timestamp>.`);
      }
    }
  }

  const chosen = local && file ? pickNewer(local, file) : file ?? local;
  if (!chosen) return defaultData;

  if (fs && (!file || chosen === local)) {
    // No file yet (migrating localStorage) or the mirror is newer: persist it.
    // saveData only ever adds data; the localStorage copy is kept as a backup.
    saveData(chosen);
  }

  return chosen;
}

let saveQueueTimer: ReturnType<typeof setTimeout> | null = null;
let pendingData: AppData | null = null;
let isSaving = false;
let corruptFileText: string | null = null;
let fileWritesBlocked = false;

export function saveData(data: AppData): Promise<void> {
  const payload = buildPayload(data);
  pendingData = payload;

  // Mirror synchronously so the newest edit survives an immediate exit
  // (the tray "Quit" action calls std::process::exit).
  writeLocal(payload);

  if (saveQueueTimer) clearTimeout(saveQueueTimer);
  saveQueueTimer = setTimeout(() => {
    saveQueueTimer = null;
    void flushSaveQueue();
  }, SAVE_DEBOUNCE_MS);

  return Promise.resolve();
}

async function flushSaveQueue(): Promise<void> {
  if (isSaving) return;
  const data = pendingData;
  if (!data) return;
  pendingData = null;
  isSaving = true;

  try {
    const fs = await getFs();
    if (!fs) return; // Web build: the localStorage mirror is the store.
    await writeFile(fs, data);
  } catch (e) {
    console.error('Failed to save the data file:', e);
  } finally {
    isSaving = false;
    if (pendingData) void flushSaveQueue();
  }
}

async function writeFile(fs: FsModule, data: AppData): Promise<void> {
  const options = { baseDir: fs.BaseDirectory.AppData };

  if (fileWritesBlocked) {
    console.error('Refusing to overwrite the unreadable data file; the localStorage mirror still holds the latest data.');
    return;
  }

  if (corruptFileText !== null) {
    try {
      await fs.writeTextFile(`${CORRUPT_PREFIX}${Date.now()}`, corruptFileText, options);
      corruptFileText = null;
    } catch (e) {
      console.error('Could not preserve the corrupt data file; skipping this save to avoid overwriting it:', e);
      return;
    }
  }

  try {
    await fs.writeTextFile(FILE, JSON.stringify(data, null, 2), options);
  } catch (e) {
    console.error('Failed to write the data file:', e);
  }
}
