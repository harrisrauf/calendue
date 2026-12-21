/**
 * Sync controller: bridges app settings + stored credentials + the engine.
 * Owns the debounce so handlers just call `requestSync(data)` after edits.
 */

import type { AppData } from '../types';
import { connect, type DAV } from './caldav/client';
import { syncData, type DAVLikeClient, type SyncOutcome } from './caldav/sync';
import { loadCredentials } from './caldav/credentials';
import { loadSyncState, cloneData } from './syncState';

export interface SyncResult {
  ok: boolean;
  pulled?: number;
  pushed?: number;
  deletedRemote?: number;
  deletedLocal?: number;
  error?: string;
  /** The merged data after applying remote changes (present when ok). */
  data?: AppData;
}

let client: DAV | null = null;
let activeClientKey = '';

async function getClient(serverUrl: string, username: string, password: string): Promise<DAV> {
  const key = `${serverUrl}|${username}|${password.length}`;
  if (client && activeClientKey === key) return client;
  client = await connect({ serverUrl, username, password });
  activeClientKey = key;
  return client;
}

export function resetSyncClient(): void {
  client = null;
  activeClientKey = '';
}

/** Throws when settings are incomplete. */
export async function testConnection(serverUrl: string, username: string, password: string): Promise<void> {
  const dav = await connect({ serverUrl, username, password });
  const account = await dav.createAccount({ account: { accountType: 'caldav' } });
  if (!account.homeUrl) throw new Error('Connected, but no calendar home was found for this account.');
}

/**
 * Runs a full two-way sync using the settings stored in `data.sync`.
 * The engine works on a cloned copy and returns the merged data.
 */
export async function runSync(data: AppData): Promise<SyncResult> {
  const settings = data.sync;
  if (!settings?.enabled || !settings.serverUrl || !settings.username) {
    return { ok: false, error: 'CalDAV sync is not configured.' };
  }
  try {
    const password = await loadCredentials(settings.username);
    if (!password) return { ok: false, error: 'No stored password for this account.' };

    const dav = await getClient(settings.serverUrl, settings.username, password);
    const state = await loadSyncState();
    const working = cloneData(data);
    const outcome: SyncOutcome = await syncData(working, state, { client: dav as unknown as DAVLikeClient });
    return {
      ok: true,
      pulled: outcome.pulled,
      pushed: outcome.pushed,
      deletedRemote: outcome.deletedRemote,
      deletedLocal: outcome.deletedLocal,
      data: outcome.data,
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return { ok: false, error: message };
  }
}

type SyncCallback = (result: SyncResult) => void;

let timer: ReturnType<typeof setTimeout> | null = null;
let inFlight = false;
let queued = false;
let latestData: AppData | null = null;
let latestCallback: SyncCallback | null = null;

/**
 * Debounced sync request used by data-mutating handlers. `data` must be the
 * *new* state. Edits made while a sync is running are not lost: the latest
 * snapshot is re-synced once the current run finishes.
 */
export function requestSync(data: AppData, onResult: SyncCallback, delayMs = 5000): void {
  if (!data.sync?.enabled) return;
  latestData = data;
  latestCallback = onResult;

  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void execute();
  }, delayMs);
}

/** Immediate sync (manual button / launch). */
export async function syncNow(data: AppData, onResult: SyncCallback): Promise<void> {
  latestData = data;
  latestCallback = onResult;
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  await execute();
}

async function execute(): Promise<void> {
  if (inFlight) {
    queued = true;
    return;
  }
  const data = latestData;
  const callback = latestCallback;
  if (!data || !callback) return;

  inFlight = true;
  try {
    const result = await runSync(data);
    // If newer edits arrived while this run was in flight, skip the callback
    // (its data would be stale) and immediately sync the newer snapshot.
    if (latestData !== data) {
      queued = true;
    } else {
      callback(result);
    }
  } finally {
    inFlight = false;
    if (queued && latestData) {
      queued = false;
      void execute();
    }
  }
}
