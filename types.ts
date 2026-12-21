export interface EventItem {
  id: string;
  title: string;
  description?: string;
  time?: string;
  color?: EventColor;
  reminderDays?: number; // 1, 2, or 3 days before
}

export interface MonthlyEventItem {
  id: string;
  title: string;
  description?: string;
  time?: string;
  color?: EventColor;
  dayOfMonth: number; // 1-31
  reminderDays?: number;
  exceptions: string[]; // YYYY-MM-DD dates where this instance is deleted
}

export interface NoteFile {
  id: string;
  title: string;
  content: string;
  createdAt: string; // ISO string
  starred: boolean;
}

export interface TodoDayItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface ProjectChecklistItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  checklist: ProjectChecklistItem[];
}

export interface DailyTask {
  id: string;
  title: string;
  order: number;
}

export interface DailyTaskLog {
  date: string; // YYYY-MM-DD
  completedIds: string[];
}

export interface SyncSettings {
  enabled: boolean;
  serverUrl: string;
  username: string;
}

export interface AppData {
  version: number;
  lastModified: string;
  events: Record<string, EventItem[]>; // Key is YYYY-MM-DD
  notes: string; // scratchpad
  noteFiles: NoteFile[];
  monthlyEvents: MonthlyEventItem[];
  dailyTasks: DailyTask[];
  dailyTaskLogs: DailyTaskLog[]; // last 7 days only
  todoDayTasks: TodoDayItem[];
  projects: ProjectItem[];
  sidebarWidth?: number;
  autoStartRegistered?: boolean;
  sync?: SyncSettings;
}

export const APP_DATA_KEY = 'glasscalendar_data';

export const defaultData: AppData = {
  version: 2,
  lastModified: new Date().toISOString(),
  events: {},
  notes: "",
  noteFiles: [],
  monthlyEvents: [],
  dailyTasks: [],
  dailyTaskLogs: [],
  todoDayTasks: [],
  projects: [],
  sidebarWidth: 320,
  sync: {
    enabled: false,
    serverUrl: '',
    username: '',
  },
};

export type EventColor = 'blue' | 'red' | 'green' | 'amber' | 'purple' | 'pink' | 'cyan' | 'gray';

export const EVENT_COLORS: EventColor[] = ['blue', 'red', 'green', 'amber', 'purple', 'pink', 'cyan', 'gray'];

export const COLOR_THEMES: Record<EventColor, { dot: string; text: string; badge: string; shadow: string }> = {
  blue: {
    dot: "bg-blue-400",
    shadow: "shadow-[0_0_8px_rgba(96,165,250,0.6)]",
    text: "text-blue-400 [text-shadow:0_0_10px_rgba(96,165,250,0.5)]",
    badge: "bg-blue-500/10 text-blue-300",
  },
  red: {
    dot: "bg-red-400",
    shadow: "shadow-[0_0_8px_rgba(248,113,113,0.6)]",
    text: "text-red-400 [text-shadow:0_0_10px_rgba(248,113,113,0.5)]",
    badge: "bg-red-500/10 text-red-300",
  },
  green: {
    dot: "bg-emerald-400",
    shadow: "shadow-[0_0_8px_rgba(52,211,153,0.6)]",
    text: "text-emerald-400 [text-shadow:0_0_10px_rgba(52,211,153,0.5)]",
    badge: "bg-emerald-500/10 text-emerald-300",
  },
  amber: {
    dot: "bg-amber-400",
    shadow: "shadow-[0_0_8px_rgba(251,191,36,0.6)]",
    text: "text-amber-400 [text-shadow:0_0_10px_rgba(251,191,36,0.5)]",
    badge: "bg-amber-500/10 text-amber-300",
  },
  purple: {
    dot: "bg-purple-400",
    shadow: "shadow-[0_0_8px_rgba(192,132,252,0.6)]",
    text: "text-purple-400 [text-shadow:0_0_10px_rgba(192,132,252,0.5)]",
    badge: "bg-purple-500/10 text-purple-300",
  },
  pink: {
    dot: "bg-pink-400",
    shadow: "shadow-[0_0_8px_rgba(244,114,182,0.6)]",
    text: "text-pink-400 [text-shadow:0_0_10px_rgba(244,114,182,0.5)]",
    badge: "bg-pink-500/10 text-pink-300",
  },
  cyan: {
    dot: "bg-cyan-400",
    shadow: "shadow-[0_0_8px_rgba(34,211,238,0.6)]",
    text: "text-cyan-400 [text-shadow:0_0_10px_rgba(34,211,238,0.5)]",
    badge: "bg-cyan-500/10 text-cyan-300",
  },
  gray: {
    dot: "bg-neutral-400",
    shadow: "shadow-[0_0_8px_rgba(163,163,163,0.6)]",
    text: "text-neutral-400 [text-shadow:0_0_10px_rgba(163,163,163,0.4)]",
    badge: "bg-white/5 text-neutral-300",
  }
};