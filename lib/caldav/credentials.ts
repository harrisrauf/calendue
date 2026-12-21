/**
 * CalDAV credentials (password only) stored in Windows Credential Manager
 * through Tauri commands. Falls back to an in-memory map in the web build.
 */

import { invoke, isTauri } from '@tauri-apps/api/core';

const memory = new Map<string, string>();

export async function saveCredentials(username: string, password: string): Promise<void> {
  if (isTauri()) {
    await invoke('save_caldav_credentials', { username, password });
    return;
  }
  memory.set(username, password);
}

export async function loadCredentials(username: string): Promise<string | null> {
  if (isTauri()) {
    return await invoke<string | null>('load_caldav_credentials', { username });
  }
  return memory.get(username) ?? null;
}

export async function deleteCredentials(username: string): Promise<void> {
  if (isTauri()) {
    await invoke('delete_caldav_credentials', { username });
    return;
  }
  memory.delete(username);
}
