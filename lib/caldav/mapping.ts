/**
 * iCalendar mapping between GlassCalendar models and VEVENT/VTODO.
 *
 * Design notes (from the CalDAV research):
 * - Timed items use UTC date-times to avoid TZID interpretation bugs.
 * - All-day items use VALUE=DATE.
 * - Tasks carry STATUS + COMPLETED + PERCENT-COMPLETE; no VALARM (iOS
 *   uses its own "All-Day Reminders" time for all-day tasks).
 * - Event reminders are DISPLAY alarms relative to the start.
 * - Hashing is done on the *model*, not the serialized iCal, so volatile
 *   DTSTAMP/LAST-MODIFIED fields can't cause false "changed" detection.
 */

import ICAL from 'ical.js';
import type { DailyTask, EventItem, MonthlyEventItem, TodoDayItem } from '../../types';

const PRODID = '-//GlassCalendar//CalDAV 1.0//EN';
export const EVENTS_SUFFIX = '@glasscalendar';
export const TASKS_SUFFIX = '@glasscalendar-tasks';
export const ROUTINE_PREFIX = 'routine-';

export type ComponentKind = 'event' | 'monthly' | 'todo' | 'routine';

export interface RemoteTaskRecord {
  kind: 'todo' | 'routine';
  id: string;
  dateKey?: string;
  title: string;
  completed: boolean;
  description?: string;
}

export function modelHash(value: unknown): string {
  const json = JSON.stringify(value);
  let h = 5381;
  for (let i = 0; i < json.length; i++) h = ((h << 5) + h + json.charCodeAt(i)) >>> 0;
  return h.toString(16);
}

function utf8Hash(value: string): string {
  let h = 5381;
  for (let i = 0; i < value.length; i++) h = ((h << 5) + h + value.charCodeAt(i)) >>> 0;
  return h.toString(16);
}

export function contentHash(iCal: string): string {
  return utf8Hash(iCal);
}

function baseCalendar(): ICAL.Component {
  const vcal = new ICAL.Component(['vcalendar', [], []]);
  vcal.addPropertyWithValue('version', '2.0');
  vcal.addPropertyWithValue('prodid', PRODID);
  return vcal;
}

function localDateTime(dateKey: string, time: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  const [hh, mm] = (time || '00:00').split(':').map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0, 0);
}

function utc(date: Date): ICAL.Time {
  return ICAL.Time.fromJSDate(date, true);
}

function dateOnly(dateKey: string): ICAL.Time {
  const time = ICAL.Time.fromDateString(dateKey);
  time.isDate = true;
  return time;
}

function nextDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const next = new Date(y, m - 1, d + 1);
  const mm = String(next.getMonth() + 1).padStart(2, '0');
  const dd = String(next.getDate()).padStart(2, '0');
  return `${next.getFullYear()}-${mm}-${dd}`;
}

function addDisplayAlarm(component: ICAL.Component, triggerSeconds: number) {
  const alarm = new ICAL.Component('valarm');
  alarm.addPropertyWithValue('action', 'DISPLAY');
  alarm.addPropertyWithValue('description', 'Reminder');
  alarm.addPropertyWithValue('trigger', ICAL.Duration.fromSeconds(triggerSeconds));
  component.addSubcomponent(alarm);
}

function addEventTimes(vevent: ICAL.Component, dateKey: string, time?: string): void {
  if (time) {
    const start = localDateTime(dateKey, time);
    vevent.addPropertyWithValue('dtstart', utc(start));
    vevent.addPropertyWithValue('dtend', utc(new Date(start.getTime() + 30 * 60 * 1000)));
  } else {
    vevent.addPropertyWithValue('dtstart', dateOnly(dateKey));
    vevent.addPropertyWithValue('dtend', dateOnly(nextDateKey(dateKey)));
  }
}

function addReminder(vevent: ICAL.Component, reminderDays?: number) {
  if (!reminderDays) return;
  addDisplayAlarm(vevent, -reminderDays * 86400);
  addDisplayAlarm(vevent, 0);
}

export function eventToICal(event: EventItem, dateKey: string, sequence = 0): string {
  const vcal = baseCalendar();
  const vevent = new ICAL.Component('vevent');
  vevent.addPropertyWithValue('uid', `${event.id}${EVENTS_SUFFIX}`);
  vevent.addPropertyWithValue('dtstamp', ICAL.Time.now());
  vevent.addPropertyWithValue('last-modified', ICAL.Time.now());
  vevent.addPropertyWithValue('sequence', sequence);
  vevent.addPropertyWithValue('summary', event.title);
  if (event.description) vevent.addPropertyWithValue('description', event.description);
  if (event.color) vevent.addPropertyWithValue('x-glass-color', event.color);
  addEventTimes(vevent, dateKey, event.time);
  addReminder(vevent, event.reminderDays);
  vcal.addSubcomponent(vevent);
  return vcal.toString();
}

export function monthlyToICal(event: MonthlyEventItem, sequence = 0): string {
  const vcal = baseCalendar();
  const vevent = new ICAL.Component('vevent');
  // Anchor the recurring series on the earliest possible occurrence so EXDATEs
  // can reference real dates; the app shows it by dayOfMonth.
  const anchorYear = 2024;
  const anchorKey = `${anchorYear}-${String(((event.dayOfMonth - 1) % 12) + 1).padStart(2, '0')}-${String(event.dayOfMonth).padStart(2, '0')}`;
  vevent.addPropertyWithValue('uid', `${event.id}${EVENTS_SUFFIX}`);
  vevent.addPropertyWithValue('dtstamp', ICAL.Time.now());
  vevent.addPropertyWithValue('last-modified', ICAL.Time.now());
  vevent.addPropertyWithValue('sequence', sequence);
  vevent.addPropertyWithValue('summary', event.title);
  if (event.description) vevent.addPropertyWithValue('description', event.description);
  if (event.color) vevent.addPropertyWithValue('x-glass-color', event.color);
  vevent.addPropertyWithValue(
    'rrule',
    ICAL.Recur.fromString(`FREQ=MONTHLY;BYMONTHDAY=${event.dayOfMonth}`),
  );
  addEventTimes(vevent, anchorKey, event.time);
  for (const exception of event.exceptions) {
    if (event.time) {
      vevent.addPropertyWithValue('exdate', utc(localDateTime(exception, event.time)));
    } else {
      vevent.addPropertyWithValue('exdate', dateOnly(exception));
    }
  }
  addReminder(vevent, event.reminderDays);
  vcal.addSubcomponent(vevent);
  return vcal.toString();
}

function applyTaskCompletion(vtodo: ICAL.Component, completed: boolean) {
  if (completed) {
    vtodo.addPropertyWithValue('status', 'COMPLETED');
    vtodo.addPropertyWithValue('completed', ICAL.Time.now());
    vtodo.addPropertyWithValue('percent-complete', 100);
  } else {
    vtodo.addPropertyWithValue('status', 'NEEDS-ACTION');
    vtodo.addPropertyWithValue('percent-complete', 0);
  }
}

export function todoDayToICal(todo: TodoDayItem, dateKey: string, sequence = 0): string {
  const vcal = baseCalendar();
  const vtodo = new ICAL.Component('vtodo');
  vtodo.addPropertyWithValue('uid', `${todo.id}${TASKS_SUFFIX}`);
  vtodo.addPropertyWithValue('dtstamp', ICAL.Time.now());
  vtodo.addPropertyWithValue('last-modified', ICAL.Time.now());
  vtodo.addPropertyWithValue('sequence', sequence);
  vtodo.addPropertyWithValue('summary', todo.title);
  // iOS Reminders needs a start + due date to place the task on a day.
  vtodo.addPropertyWithValue('dtstart', dateOnly(dateKey));
  vtodo.addPropertyWithValue('due', dateOnly(dateKey));
  applyTaskCompletion(vtodo, todo.completed);
  vcal.addSubcomponent(vtodo);
  return vcal.toString();
}

export function routineUid(taskId: string, dateKey: string): string {
  return `${ROUTINE_PREFIX}${taskId}-${dateKey}${TASKS_SUFFIX}`;
}

export function routineToICal(task: DailyTask, dateKey: string, completed: boolean, sequence = 0): string {
  const vcal = baseCalendar();
  const vtodo = new ICAL.Component('vtodo');
  vtodo.addPropertyWithValue('uid', routineUid(task.id, dateKey));
  vtodo.addPropertyWithValue('dtstamp', ICAL.Time.now());
  vtodo.addPropertyWithValue('last-modified', ICAL.Time.now());
  vtodo.addPropertyWithValue('sequence', sequence);
  vtodo.addPropertyWithValue('summary', task.title);
  vtodo.addPropertyWithValue('dtstart', dateOnly(dateKey));
  vtodo.addPropertyWithValue('due', dateOnly(dateKey));
  applyTaskCompletion(vtodo, completed);
  vcal.addSubcomponent(vtodo);
  return vcal.toString();
}

export function parseUid(uid: string): { id: string; kind: ComponentKind; dateKey?: string } | null {
  if (uid.endsWith(EVENTS_SUFFIX)) {
    return { id: uid.slice(0, -EVENTS_SUFFIX.length), kind: 'event' };
  }
  if (uid.endsWith(TASKS_SUFFIX)) {
    const base = uid.slice(0, -TASKS_SUFFIX.length);
    if (base.startsWith(ROUTINE_PREFIX)) {
      const rest = base.slice(ROUTINE_PREFIX.length);
      const dateKey = rest.slice(-10);
      const id = rest.slice(0, -11);
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey) && id) {
        return { id, kind: 'routine', dateKey };
      }
      return null;
    }
    return { id: base, kind: 'todo' };
  }
  return null;
}

export interface ParsedEvent {
  kind: 'event' | 'monthly';
  id: string;
  uid: string;
  title: string;
  description?: string;
  time?: string;
  dateKey?: string;
  dayOfMonth?: number;
  color?: string;
  reminderDays?: number;
  exceptions: string[];
  rrule?: string;
}

export function parseEventComponent(iCal: string): ParsedEvent | null {
  const root = safeParse(iCal);
  const vevent = root?.getFirstSubcomponent('vevent');
  if (!vevent) return null;
  const uid = str(vevent.getFirstPropertyValue('uid'));
  if (!uid) return null;
  const parsedUid = parseUid(uid);
  const isGlassEvent = parsedUid?.kind === 'event' || parsedUid?.kind === 'monthly';
  if (!isGlassEvent && !uid.endsWith(EVENTS_SUFFIX)) return null;
  const dtstart = vevent.getFirstPropertyValue('dtstart') as ICAL.Time | null;
  const rrule = vevent.getFirstPropertyValue('rrule');
  const isMonthly = !!rrule;
  const reminder = reminderDaysFrom(vevent);
  const exceptions = vevent.getAllProperties('exdate').flatMap(p => {
    return p.getValues().map(v => {
      const time = v as ICAL.Time;
      return `${time.year}-${String(time.month).padStart(2, '0')}-${String(time.day).padStart(2, '0')}`;
    });
  });

  return {
    kind: isMonthly ? 'monthly' : 'event',
    id: parsedUid?.id ?? uid.replace(EVENTS_SUFFIX, ''),
    uid,
    title: str(vevent.getFirstPropertyValue('summary')) ?? '',
    description: str(vevent.getFirstPropertyValue('description')) || undefined,
    time: dtstart && !dtstart.isDate ? `${String(dtstart.hour).padStart(2, '0')}:${String(dtstart.minute).padStart(2, '0')}` : undefined,
    dateKey: dtstart ? `${dtstart.year}-${String(dtstart.month).padStart(2, '0')}-${String(dtstart.day).padStart(2, '0')}` : undefined,
    dayOfMonth: dtstart?.day,
    color: str(vevent.getFirstPropertyValue('x-glass-color')) ?? undefined,
    reminderDays: reminder,
    exceptions,
    rrule: rrule ? String(rrule) : undefined,
  };
}

function reminderDaysFrom(vevent: ICAL.Component): number | undefined {
  const alarms = vevent.getAllSubcomponents('valarm');
  let days: number | undefined;
  for (const alarm of alarms) {
    const trigger = alarm.getFirstPropertyValue('trigger');
    if (trigger instanceof ICAL.Duration && trigger.isNegative && trigger.days > 0) {
      const d = Math.abs(trigger.days);
      if (days === undefined || d < days) days = d;
    }
  }
  return days;
}

export function parseTaskComponent(iCal: string): RemoteTaskRecord | null {
  const root = safeParse(iCal);
  const vtodo = root?.getFirstSubcomponent('vtodo');
  if (!vtodo) return null;
  const uid = str(vtodo.getFirstPropertyValue('uid'));
  if (!uid) return null;
  const parsedUid = parseUid(uid);
  if (!parsedUid || (parsedUid.kind !== 'todo' && parsedUid.kind !== 'routine')) return null;
  const status = str(vtodo.getFirstPropertyValue('status')) ?? '';
  return {
    kind: parsedUid.kind,
    id: parsedUid.id,
    dateKey: parsedUid.dateKey,
    title: str(vtodo.getFirstPropertyValue('summary')) ?? '',
    completed: status.toUpperCase() === 'COMPLETED',
    description: str(vtodo.getFirstPropertyValue('description')) || undefined,
  };
}

function safeParse(iCal: string): ICAL.Component | null {
  try {
    return ICAL.Component.fromString(iCal);
  } catch {
    return null;
  }
}

function str(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined;
  return String(value);
}
