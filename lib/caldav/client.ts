/**
 * CalDAV transport + client construction.
 *
 * Uses the Tauri HTTP plugin's Rust-backed fetch so requests are not subject
 * to webview CORS (CalDAV servers don't send CORS headers). tsdav accepts a
 * custom `fetch`, so everything else stays standard.
 *
 * `createDAVClient` returns methods with the account and fetch already bound,
 * so callers invoke them without per-call plumbing.
 */

import { fetch as tauriFetch } from '@tauri-apps/plugin-http';
import { createDAVClient } from 'tsdav';

export interface CalDAVConnection {
  serverUrl: string;
  username: string;
  password: string;
}

export type DAV = Awaited<ReturnType<typeof createDAVClient>>;

export async function connect(connection: CalDAVConnection): Promise<DAV> {
  return await createDAVClient({
    serverUrl: connection.serverUrl,
    credentials: { username: connection.username, password: connection.password },
    authMethod: 'Basic',
    defaultAccountType: 'caldav',
    fetch: tauriFetch as unknown as typeof globalThis.fetch,
  });
}
