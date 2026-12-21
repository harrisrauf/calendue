/**
 * Sync state persisted next to the data file (`sync-state.json`).
 * Kept separate from AppData so user-data backups stay clean and sync
 * bookkeeping can be reset independently.
 */

import { AppData, defaultData } from '../types';

export interface SyncObjectState {
  hash: string;
  etag: string;
  href: string;
  sequence: number;
}

export interface SyncState {
  version: number;
  lastSyncAt?: string;
  lastSyncStatus?: 'ok' | 'error';
  lastSyncError?: string;
  collections: {
    events?: { href: string; ctag?: string };
    tasks?: { href: string; ctag?: string };
  };
  objects: Record<string, SyncObjectState>;
}

const SYNC_FILE = import.meta.env?.DEV ? 'sync-state.dev.json' : 'sync-state.json';

export const defaultSyncState: SyncState = {
  version: 1,
  collections: {},
  objects: {},
};

async function getFs(): Promise<typeof import('@tauri-apps/plugin-fs') | null> {
  if (typeof window === 'undefined' || !(window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__) {
    return null;
  }
  try {
    return await import('@tauri-apps/plugin-fs');
  } catch {
    return null;
  }
}

function parseState(text: string): SyncState | null {
  try {
    const parsed = JSON.parse(text) as Partial<SyncState>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return {
      version: 1,
      lastSyncAt: typeof parsed.lastSyncAt === 'string' ? parsed.lastSyncAt : undefined,
      lastSyncStatus: parsed.lastSyncStatus === 'ok' || parsed.lastSyncStatus === 'error' ? parsed.lastSyncStatus : undefined,
      lastSyncError: typeof parsed.lastSyncError === 'string' ? parsed.lastSyncError : undefined,
      collections: parsed.collections && typeof parsed.collections === 'object' ? parsed.collections : {},
      objects: parsed.objects && typeof parsed.objects === 'object' ? parsed.objects : {},
    };
  } catch {
    return null;
  }
}

export async function loadSyncState(): Promise<SyncState> {
  const fs = await getFs();
  if (!fs) {
    try {
      const stored = localStorage.getItem('glasscalendar_sync_state');
      return stored ? parseState(stored) ?? defaultSyncState : defaultSyncState;
    } catch {
      return defaultSyncState;
    }
  }
  try {
    const text = await fs.readTextFile(SYNC_FILE, { baseDir: fs.BaseDirectory.AppData });
    return parseState(text) ?? defaultSyncState;
  } catch {
    return defaultSyncState;
  }
}

export async function saveSyncState(state: SyncState): Promise<void> {
  const payload = { ...state, version: 1 };
  const fs = await getFs();
  if (!fs) {
    try {
      localStorage.setItem('glasscalendar_sync_state', JSON.stringify(payload));
    } catch {
      // Non-fatal: sync state can be rebuilt by a full resync.
    }
    return;
  }
  try {
    await fs.writeTextFile(SYNC_FILE, JSON.stringify(payload, null, 2), { baseDir: fs.BaseDirectory.AppData });
  } catch (e) {
    console.error('Failed to save sync state:', e);
  }
}

export function cloneData(data: AppData): AppData {
  return JSON.parse(JSON.stringify({ ...defaultData, ...data })) as AppData;
}
