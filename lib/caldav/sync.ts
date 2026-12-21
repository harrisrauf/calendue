/**
 * CalDAV two-way sync engine.
 *
 * Model
 * -----
 * Every synced object has a stable key:
 *   `<localId>@event:<dateKey>`       one dated event
 *   `<localId>@monthly`               one monthly recurring event
 *   `<localId>@todo`                  one todo-day item
 *   `<routineTaskId>@routine:<date>`  one routine instance for a day
 *
 * `sync-state.json` maps each key to remote href + etag + a hash of the local
 * *model* (title/date/completed/...). Volatile iCal fields (DTSTAMP,
 * LAST-MODIFIED) therefore never cause false "changed" detection.
 *
 * Cycle
 * -----
 * 1. Ensure the two collections exist.
 * 2. Pull remote objects whose etag differs from the stored one (remote wins
 *    on conflicts) and propagate remote deletions to local data.
 * 3. Push local keys whose model hash differs from the snapshot (new keys
 *    included) with If-None-Match / If-Match semantics.
 * 4. Persist etags + hashes only after the corresponding remote operation
 *    succeeded, so a failed sync is retried next time.
 */

import type { AppData, EventItem, MonthlyEventItem } from '../../types';
import {
  contentHash,
  eventToICal,
  modelHash,
  monthlyToICal,
  parseEventComponent,
  parseTaskComponent,
  routineToICal,
  todoDayToICal,
  type ParsedEvent,
  type RemoteTaskRecord,
} from './mapping';
import { saveSyncState, type SyncState } from '../syncState';
import { formatDateKey } from '../date';

export interface RemoteCalendar {
  url: string;
  displayName?: string | Record<string, unknown>;
  components?: string[];
  ctag?: string;
}

export interface RemoteObject {
  url: string;
  etag?: string;
  data?: string;
}

export interface DAVLikeClient {
  createAccount: (params: { account: { accountType: 'caldav' } }) => Promise<{ homeUrl?: string }>;
  fetchCalendars: (params: Record<string, unknown>) => Promise<RemoteCalendar[]>;
  makeCalendar: (params: Record<string, unknown>) => Promise<unknown>;
  fetchCalendarObjects: (params: Record<string, unknown>) => Promise<RemoteObject[]>;
  createCalendarObject: (params: Record<string, unknown>) => Promise<Response>;
  updateCalendarObject: (params: Record<string, unknown>) => Promise<Response>;
  deleteCalendarObject: (params: Record<string, unknown>) => Promise<Response>;
}

export interface SyncContext {
  client: DAVLikeClient;
  /** Injectable clock for tests; defaults to the current time. */
  now?: Date;
}

export interface SyncOutcome {
  pulled: number;
  pushed: number;
  deletedRemote: number;
  deletedLocal: number;
  data: AppData;
  state: SyncState;
}

const EVENTS_CALENDAR = 'glasscalendar';
const TASKS_CALENDAR = 'glassreminders';

const VEVENT_FILTER = [
  { 'comp-filter': { _attributes: { name: 'VCALENDAR' }, 'comp-filter': { _attributes: { name: 'VEVENT' } } } },
];
const VTODO_FILTER = [
  { 'comp-filter': { _attributes: { name: 'VCALENDAR' }, 'comp-filter': { _attributes: { name: 'VTODO' } } } },
];

/**
 * Marks today's routine as hidden until tomorrow without touching the local
 * log, so deleting it on the phone does not resurrect it (or fake a tick).
 */
const SKIPPED_HASH = 'skipped';

function routineDateFromKey(key: string): string | null {
  const marker = '@routine:';
  const index = key.indexOf(marker);
  return index >= 0 ? key.slice(index + marker.length) : null;
}

interface LocalObject {
  hash: string;
  iCal: string;
  calendarUrl: string;
}

function calendarName(calendar: RemoteCalendar): string {
  const name = calendar.displayName;
  if (typeof name === 'string') return name.replace(/^"|"$/g, '');
  if (name && typeof name === 'object' && 'text' in (name as Record<string, unknown>)) {
    return String((name as { text: unknown }).text);
  }
  return '';
}

async function ensureCollections(ctx: SyncContext): Promise<{ events: RemoteCalendar; tasks: RemoteCalendar }> {
  const account = await ctx.client.createAccount({ account: { accountType: 'caldav' } });
  const homeUrl = account.homeUrl?.replace(/\/$/, '');
  if (!homeUrl) throw new Error('CalDAV discovery failed: no calendar home found.');

  let calendars = await ctx.client.fetchCalendars({});
  let events = calendars.find(c => calendarName(c) === EVENTS_CALENDAR);
  let tasks = calendars.find(c => calendarName(c) === TASKS_CALENDAR);

  if (!events) {
    await ctx.client.makeCalendar({
      url: `${homeUrl}/${EVENTS_CALENDAR}`,
      props: {
        'd:displayname': EVENTS_CALENDAR,
        'c:calendar-description': 'GlassCalendar events',
        'c:supported-calendar-component-set': [{ _attributes: { name: 'VEVENT' }, _text: '' }],
      },
    });
  }
  if (!tasks) {
    await ctx.client.makeCalendar({
      url: `${homeUrl}/${TASKS_CALENDAR}`,
      props: {
        'd:displayname': TASKS_CALENDAR,
        'c:calendar-description': 'GlassCalendar tasks',
        'c:supported-calendar-component-set': [{ _attributes: { name: 'VTODO' }, _text: '' }],
      },
    });
  }
  if (!events || !tasks) {
    calendars = await ctx.client.fetchCalendars({});
    events = calendars.find(c => calendarName(c) === EVENTS_CALENDAR);
    tasks = calendars.find(c => calendarName(c) === TASKS_CALENDAR);
  }
  if (!events || !tasks) throw new Error('Could not create or find the GlassCalendar CalDAV collections.');
  return { events, tasks };
}

function buildLocalObjects(data: AppData, eventsUrl: string, tasksUrl: string, sequences: SyncState['objects'], todayKey: string): Map<string, LocalObject> {
  const map = new Map<string, LocalObject>();

  for (const [dateKey, list] of Object.entries(data.events)) {
    for (const event of list) {
      const key = `${event.id}@event:${dateKey}`;
      map.set(key, {
        hash: modelHash(eventModel(event, dateKey)),
        iCal: eventToICal(event, dateKey, sequences[key]?.sequence ?? 0),
        calendarUrl: eventsUrl,
      });
    }
  }

  for (const monthly of data.monthlyEvents) {
    const key = `${monthly.id}@monthly`;
    map.set(key, {
      hash: modelHash(monthlyModel(monthly)),
      iCal: monthlyToICal(monthly, sequences[key]?.sequence ?? 0),
      calendarUrl: eventsUrl,
    });
  }

  for (const todo of data.todoDayTasks) {
    const key = `${todo.id}@todo`;
    const dateKey = todayKey;
    map.set(key, {
      hash: modelHash({ title: todo.title, completed: todo.completed, dateKey }),
      iCal: todoDayToICal(todo, dateKey, sequences[key]?.sequence ?? 0),
      calendarUrl: tasksUrl,
    });
  }

  // Routines exist remotely only for *today*. Old instances are purged on
  // every sync so the phone never shows yesterday's (overdue) checklist.
  for (const task of data.dailyTasks) {
    const key = `${task.id}@routine:${todayKey}`;
    const completed = data.dailyTaskLogs.find(l => l.date === todayKey)?.completedIds.includes(task.id) ?? false;
    map.set(key, {
      hash: modelHash({ title: task.title, completed, dateKey: todayKey }),
      iCal: routineToICal(task, todayKey, completed, sequences[key]?.sequence ?? 0),
      calendarUrl: tasksUrl,
    });
  }

  return map;
}

function eventModel(event: EventItem, dateKey: string) {
  return {
    title: event.title,
    description: event.description,
    time: event.time,
    color: event.color,
    reminderDays: event.reminderDays,
    dateKey,
  };
}

function monthlyModel(monthly: MonthlyEventItem) {
  return {
    title: monthly.title,
    description: monthly.description,
    time: monthly.time,
    color: monthly.color,
    dayOfMonth: monthly.dayOfMonth,
    reminderDays: monthly.reminderDays,
    exceptions: monthly.exceptions,
  };
}

function applyEvent(data: AppData, parsed: ParsedEvent): string | null {
  if (parsed.kind === 'monthly' && parsed.rrule) {
    const next: MonthlyEventItem = {
      id: parsed.id,
      title: parsed.title,
      description: parsed.description,
      time: parsed.time,
      color: (parsed.color as MonthlyEventItem['color']) ?? 'blue',
      dayOfMonth: parsed.dayOfMonth ?? 1,
      reminderDays: parsed.reminderDays,
      exceptions: parsed.exceptions,
    };
    const existing = data.monthlyEvents.find(m => m.id === parsed.id);
    if (existing) Object.assign(existing, next);
    else data.monthlyEvents.push(next);
    return `${parsed.id}@monthly`;
  }
  if (!parsed.dateKey) return null;
  const event: EventItem = {
    id: parsed.id,
    title: parsed.title,
    description: parsed.description,
    time: parsed.time,
    color: (parsed.color as EventItem['color']) ?? 'blue',
    reminderDays: parsed.reminderDays,
  };
  const list = data.events[parsed.dateKey] ?? [];
  const index = list.findIndex(e => e.id === parsed.id);
  if (index >= 0) list[index] = event;
  else list.push(event);
  data.events[parsed.dateKey] = list;
  return `${parsed.id}@event:${parsed.dateKey}`;
}

function applyTask(data: AppData, task: RemoteTaskRecord, todayKey: string): string | null {
  if (task.kind === 'todo') {
    const existing = data.todoDayTasks.find(t => t.id === task.id);
    if (existing) {
      existing.completed = task.completed;
      if (task.title) existing.title = task.title;
    } else {
      data.todoDayTasks.push({ id: task.id, title: task.title, completed: task.completed });
    }
    return `${task.id}@todo`;
  }
  if (task.kind === 'routine' && task.dateKey) {
    // Defensive: only today's routine checks are meaningful. Crediting an old
    // day would show a false completion in the app's history/stats.
    if (task.dateKey !== todayKey) return null;
    // A check on the phone may arrive before any local log exists for the day.
    let log = data.dailyTaskLogs.find(l => l.date === task.dateKey);
    if (!log) {
      log = { date: task.dateKey, completedIds: [] };
      data.dailyTaskLogs.push(log);
    }
    const has = log.completedIds.includes(task.id);
    if (task.completed && !has) log.completedIds = [...log.completedIds, task.id];
    if (!task.completed && has) log.completedIds = log.completedIds.filter(id => id !== task.id);
    return `${task.id}@routine:${task.dateKey}`;
  }
  return null;
}

function removeLocalByKey(data: AppData, key: string): boolean {
  const at = key.lastIndexOf('@');
  if (at < 0) return false;
  const id = key.slice(0, at);
  const [variant, dateKey] = key.slice(at + 1).split(':');

  if (variant === 'monthly') {
    const before = data.monthlyEvents.length;
    data.monthlyEvents = data.monthlyEvents.filter(m => m.id !== id);
    return data.monthlyEvents.length !== before;
  }
  if (variant === 'event' && dateKey) {
    const list = data.events[dateKey];
    if (!list) return false;
    const next = list.filter(e => e.id !== id);
    if (next.length === list.length) return false;
    if (next.length > 0) data.events[dateKey] = next;
    else delete data.events[dateKey];
    return true;
  }
  if (variant === 'todo') {
    const before = data.todoDayTasks.length;
    data.todoDayTasks = data.todoDayTasks.filter(t => t.id !== id);
    return data.todoDayTasks.length !== before;
  }
  if (variant === 'routine' && dateKey) {
    const log = data.dailyTaskLogs.find(l => l.date === dateKey);
    if (!log) return false;
    const before = log.completedIds.length;
    log.completedIds = log.completedIds.filter(cid => cid !== id);
    return log.completedIds.length !== before;
  }
  return false;
}

function filenameForKey(key: string): string {
  return `${contentHash(key)}.ics`;
}

function etagOf(response: Response | undefined): string | undefined {
  const etag = response?.headers?.get?.('etag');
  return etag ? etag.replace(/^W\//, '') : undefined;
}

async function fetchOne(ctx: SyncContext, calendarUrl: string, filename: string): Promise<RemoteObject | undefined> {
  try {
    const href = `${calendarUrl.replace(/\/$/, '')}/${filename}`;
    const objects = await ctx.client.fetchCalendarObjects({
      calendar: { url: calendarUrl },
      objectUrls: [href],
    });
    return objects[0];
  } catch {
    return undefined;
  }
}

export async function syncData(data: AppData, state: SyncState, ctx: SyncContext): Promise<SyncOutcome> {
  const nextState: SyncState = {
    ...state,
    collections: { ...state.collections },
    objects: { ...state.objects },
  };

  const todayKey = formatDateKey(ctx.now ?? new Date());

  const { events, tasks } = await ensureCollections(ctx);
  nextState.collections.events = { href: events.url, ctag: events.ctag };
  nextState.collections.tasks = { href: tasks.url, ctag: tasks.ctag };

  let pulled = 0;
  let pushed = 0;
  let deletedRemote = 0;
  let deletedLocal = 0;

  const remoteObjects = [
    ...(await ctx.client.fetchCalendarObjects({ calendar: events, filters: VEVENT_FILTER })),
    ...(await ctx.client.fetchCalendarObjects({ calendar: tasks, filters: VTODO_FILTER })),
  ];
  const remoteByHref = new Map<string, RemoteObject>();
  for (const remote of remoteObjects) remoteByHref.set(remote.url, remote);

  // ---- Purge every non-today routine remotely (keeps the phone clean) ----
  // This runs before pull so stale instances never touch local state, and it
  // also catches orphans that predate sync state (e.g. state file deleted).
  const purgedHrefs = new Set<string>();
  for (const remote of remoteObjects) {
    if (!remote.data) continue;
    const task = parseTaskComponent(remote.data);
    if (!task || task.kind !== 'routine' || task.dateKey === todayKey) continue;
    try {
      await ctx.client.deleteCalendarObject({
        calendarObject: { url: remote.url, etag: remote.etag },
      });
      deletedRemote++;
    } catch (e) {
      console.warn(`CalDAV routine purge failed for ${remote.url}:`, e);
    }
    purgedHrefs.add(remote.url);
  }
  remoteObjects.splice(0, remoteObjects.length, ...remoteObjects.filter(r => !purgedHrefs.has(r.url)));
  for (const href of purgedHrefs) remoteByHref.delete(href);

  // Drop sync-state entries that pointed at purged (or any non-today) routines.
  for (const [key, object] of Object.entries(nextState.objects)) {
    const isRoutine = key.includes('@routine:');
    const dateKey = routineDateFromKey(key);
    if (purgedHrefs.has(object.href) || (isRoutine && dateKey !== todayKey)) {
      delete nextState.objects[key];
    }
  }

  // ---- Pull (remote to local), remote wins on conflicts -----------------
  for (const remote of remoteObjects) {
    if (!remote.data) continue;
    const known = Object.entries(nextState.objects).find(([, object]) => object.href === remote.url);
    if (known && known[1].etag === remote.etag) continue;

    const parsedEvent = parseEventComponent(remote.data);
    const parsedTask = parsedEvent ? null : parseTaskComponent(remote.data);

    // A routine check is only meaningful for today; never credit an old day.
    if (parsedTask?.kind === 'routine' && parsedTask.dateKey !== todayKey) continue;

    const key = parsedEvent ? applyEvent(data, parsedEvent) : parsedTask ? applyTask(data, parsedTask, todayKey) : null;
    if (!key) continue;
    pulled++;

    const applied = buildLocalObjects(data, events.url, tasks.url, nextState.objects, todayKey).get(key);
    if (known) delete nextState.objects[known[0]];
    nextState.objects[key] = {
      href: remote.url,
      etag: remote.etag ?? '',
      hash: applied?.hash ?? '',
      sequence: (known?.[1].sequence ?? 0) + 1,
    };
  }

  // ---- Remote deletions to local (todays only for routines) -------------
  for (const [key, object] of Object.entries(nextState.objects)) {
    if (remoteByHref.has(object.href)) continue;

    // Today's routine deleted on the phone: keep it hidden for the rest of the
    // day instead of resurrecting it, and never touch the local log.
    if (key.includes('@routine:') && routineDateFromKey(key) === todayKey) {
      nextState.objects[key] = { href: '', etag: '', hash: SKIPPED_HASH, sequence: object.sequence };
      continue;
    }

    const removed = removeLocalByKey(data, key);
    delete nextState.objects[key];
    if (removed) deletedLocal++;
  }

  // ---- Push (local to remote) -------------------------------------------
  const local = buildLocalObjects(data, events.url, tasks.url, nextState.objects, todayKey);
  for (const [key, object] of local) {
    const known = nextState.objects[key];
    if (known && (known.hash === object.hash || known.hash === SKIPPED_HASH)) continue;

    try {
      let response: Response | undefined;
      if (known) {
        response = await ctx.client.updateCalendarObject({
          calendarObject: { url: known.href, etag: known.etag, data: object.iCal },
        });
        const etag = etagOf(response) ?? known.etag;
        nextState.objects[key] = { href: known.href, etag, hash: object.hash, sequence: known.sequence + 1 };
      } else {
        const filename = filenameForKey(key);
        response = await ctx.client.createCalendarObject({
          calendar: { url: object.calendarUrl },
          iCalString: object.iCal,
          filename,
        });
        let href = `${object.calendarUrl.replace(/\/$/, '')}/${filename}`;
        let etag = etagOf(response) ?? '';
        if (!etag) {
          const created = remoteByHref.get(href) ?? (await fetchOne(ctx, object.calendarUrl, filename));
          if (created) {
            href = created.url;
            etag = created.etag ?? '';
          }
        }
        nextState.objects[key] = { href, etag, hash: object.hash, sequence: 0 };
      }
      pushed++;
    } catch (e) {
      // A create can fail with 412 when the resource already exists (state was
      // reset, or a previous run created it). Recover by re-fetching its etag
      // and updating on the next cycle instead of losing either side.
      if (!known && isPreconditionFailed(e)) {
        const filename = filenameForKey(key);
        const existing = await fetchOne(ctx, object.calendarUrl, filename);
        if (existing) {
          try {
            const response = await ctx.client.updateCalendarObject({
              calendarObject: { url: existing.url, etag: existing.etag, data: object.iCal },
            });
            nextState.objects[key] = {
              href: existing.url,
              etag: etagOf(response) ?? existing.etag ?? '',
              hash: object.hash,
              sequence: 0,
            };
            pushed++;
            continue;
          } catch (retryError) {
            console.warn(`CalDAV recovery failed for ${key}:`, retryError);
          }
        }
      }
      delete nextState.objects[key];
      console.warn(`CalDAV push failed for ${key}:`, e);
    }
  }

  // ---- Push local deletions --------------------------------------------
  for (const [key, object] of Object.entries(nextState.objects)) {
    if (local.has(key)) continue;
    // Tombstones and already-vanished entries have no remote resource.
    if (!object.href || object.hash === SKIPPED_HASH) {
      delete nextState.objects[key];
      continue;
    }
    try {
      await ctx.client.deleteCalendarObject({
        calendarObject: { url: object.href, etag: object.etag },
      });
      deletedRemote++;
    } catch (e) {
      console.warn(`CalDAV delete failed for ${key}:`, e);
    }
    delete nextState.objects[key];
  }

  nextState.lastSyncAt = new Date().toISOString();
  nextState.lastSyncStatus = 'ok';
  nextState.lastSyncError = undefined;
  await saveSyncState(nextState);
  return { pulled, pushed, deletedRemote, deletedLocal, data, state: nextState };
}

function isPreconditionFailed(e: unknown): boolean {
  const message = e instanceof Error ? e.message : String(e);
  return /precondition|412/i.test(message);
}
