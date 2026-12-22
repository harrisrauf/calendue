import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  addMonths,
  subMonths,
  isSameMonth,
  isSameDay,
  formatDateKey,
  getCalendarDays
} from './lib/date';
import { AppData, defaultData, EventItem, MonthlyEventItem, NoteFile, DailyTask, DailyTaskLog, TodoDayItem, ProjectItem, SyncSettings } from './types';
import { twMerge } from 'tailwind-merge';
import { loadData, saveData } from './lib/storage';
import { requestSync, syncNow, type SyncResult } from './lib/sync';
import { SyncPanel, type SyncStatus } from './components/SyncPanel';

// Below this width the app switches to the compact single-pane layout. The
// Tailwind top bar uses the matching `min-[1360px]` breakpoint.
const COMPACT_BREAKPOINT = 1360;
const COMPACT_HEADER_HEIGHT = 105; // 56px row 1 + 48px tab strip + 1px border

function useIsCompactLayout() {
  const [isCompact, setIsCompact] = useState(() => window.innerWidth < COMPACT_BREAKPOINT);
  useEffect(() => {
    const fn = () => setIsCompact(window.innerWidth < COMPACT_BREAKPOINT);
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);
  return isCompact;
}
import { DayTile } from './components/DayTile';
import { TopBar } from './components/TopBar';
import { EventModal } from './components/EventModal';
import { NotesPanel } from './components/NotesPanel';
import { EventsPanel } from './components/EventsPanel';
import { DailyTasksPanel } from './components/DailyTasksPanel';
import { TodoDayPanel } from './components/TodoDayPanel';
import { ProjectsPanel } from './components/ProjectsPanel';

// OPTIMIZATION: Stable reference for empty events
const EMPTY_EVENTS: EventItem[] = [];
const EMPTY_MONTHLY: MonthlyEventItem[] = [];

// Check and fire reminders via Tauri notifications
const NOTIFICATION_PROMPT_KEY = 'glasscalendar_notification_prompted';
const notifiedReminders = new Set<string>();

async function checkReminders(data: AppData) {
  try {
    const { sendNotification, isPermissionGranted, requestPermission } = await import('@tauri-apps/plugin-notification');
    let granted = await isPermissionGranted();
    if (!granted) {
      if (localStorage.getItem(NOTIFICATION_PROMPT_KEY)) return;
      const permission = await requestPermission();
      try {
        localStorage.setItem(NOTIFICATION_PROMPT_KEY, '1');
      } catch {
        // Ignore: permission was still requested.
      }
      granted = permission === 'granted';
    }
    if (!granted) return;

    const today = new Date();
    const todayStr = formatDateKey(today);

    Object.keys(data.events)
      .filter(dateKey => dateKey >= todayStr)
      .forEach(dateKey => {
        (data.events[dateKey] || []).forEach(event => {
          if (!event.reminderDays) return;
          const reminderKey = `${dateKey}:${event.id}:${todayStr}`;
          if (notifiedReminders.has(reminderKey)) return;
          const eventDate = new Date(dateKey + 'T00:00:00');
          const notifyFrom = new Date(eventDate);
          notifyFrom.setDate(eventDate.getDate() - event.reminderDays!);
          const notifyFromStr = formatDateKey(notifyFrom);

          if (todayStr >= notifyFromStr) {
            const msDiff = eventDate.getTime() - today.getTime();
            const daysUntil = Math.max(0, Math.ceil(msDiff / (1000 * 60 * 60 * 24)));
            const when = daysUntil === 0 ? 'Today' : daysUntil === 1 ? 'Tomorrow' : `In ${daysUntil} days`;
            notifiedReminders.add(reminderKey);
            sendNotification({
              title: `📅 ${event.title}`,
              body: `${when} — ${eventDate.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}`,
            });
          }
        });
      });
  } catch (_) {
    // Not in Tauri or notifications unavailable
  }
}

// Register app to run at startup via Rust command (release builds only).
// Always runs so the registry entry self-heals after upgrades/moves; the
// dev server must never register or it would launch a console window that
// cannot reach Vite.
async function registerStartup(appData: AppData, setAppData: (d: AppData) => void) {
  if (import.meta.env?.DEV) return;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('register_autostart');
    if (!appData.autoStartRegistered) {
      const updated = { ...appData, autoStartRegistered: true };
      setAppData(updated);
      saveData(updated);
    }
  } catch (e) {
    console.warn('Autostart registration failed:', e);
  }
}

function App() {
  const [appData, setAppData] = useState<AppData>(defaultData);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [todayKey, setTodayKey] = useState(() => formatDateKey(new Date()));
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<'NOTES' | 'EVENTS' | 'TASKS' | 'TODAY' | 'PROJECTS' | 'SYNC' | null>(
    () => (window.innerWidth < COMPACT_BREAKPOINT ? null : 'NOTES'),
  );

  const [syncStatus, setSyncStatus] = useState<SyncStatus>('disabled');
  const [syncMessage, setSyncMessage] = useState('');
  const [lastSyncAt, setLastSyncAt] = useState<string | undefined>(undefined);

  const [loaded, setLoaded] = useState(false);
  const isCompact = useIsCompactLayout();

  // Keep the latest data available to long-lived callbacks (midnight timer).
  const appDataRef = useRef(appData);
  useEffect(() => {
    appDataRef.current = appData;
  }, [appData]);

  const applySyncResult = useCallback((result: SyncResult) => {
    if (result.ok) {
      if (result.data) {
        setAppData(result.data);
        saveData(result.data).catch(console.error);
      }
      setSyncStatus('ok');
      setSyncMessage(
        `Pulled ${result.pulled ?? 0}, pushed ${result.pushed ?? 0}` +
        (result.deletedRemote ? `, deleted ${result.deletedRemote}` : '') +
        (result.deletedLocal ? `, removed ${result.deletedLocal} locally` : ''),
      );
      setLastSyncAt(new Date().toISOString());
    } else {
      setSyncStatus('error');
      setSyncMessage(result.error ?? 'Sync failed.');
    }
  }, []);

  const handleSyncNow = useCallback(async () => {
    if (!appDataRef.current.sync?.enabled) return;
    setSyncStatus('syncing');
    setSyncMessage('Syncing…');
    await syncNow(appDataRef.current, applySyncResult);
  }, [applySyncResult]);

  const handleUpdateSyncSettings = useCallback((settings: SyncSettings) => {
    setAppData(current => {
      const newData = { ...current, sync: settings };
      persistData(newData);
      return newData;
    });
    if (settings.enabled) {
      setSyncStatus('idle');
      setSyncMessage('Sync enabled.');
    } else {
      setSyncStatus('disabled');
      setSyncMessage('');
    }
  }, []);

  /** Persist an edit and schedule a debounced CalDAV push. */
  const persistData = useCallback((newData: AppData) => {
    saveData(newData).catch(console.error);
    if (newData.sync?.enabled) {
      requestSync(newData, applySyncResult);
    }
  }, [applySyncResult]);

  // Initialize Data
  useEffect(() => {
    loadData().then(data => {
      setAppData(data);
      setLoaded(true);

      import('@tauri-apps/api/window').then(({ getCurrentWindow }) => {
        getCurrentWindow()?.show();
      }).catch(() => {});

      // Fire reminders on launch
      checkReminders(data);

      // Auto-sync shortly after launch when enabled
      if (data.sync?.enabled) {
        setSyncStatus('syncing');
        setSyncMessage('Syncing…');
        syncNow(data, applySyncResult).catch(() => {});
      } else {
        setSyncStatus('disabled');
      }
    });
  }, [applySyncResult]);

  // Register autostart after load
  useEffect(() => {
    if (loaded) {
      registerStartup(appDataRef.current, setAppData);
    }
  }, [loaded]);

  // Midnight Sync Timer
  useEffect(() => {
    let previousKey = formatDateKey(new Date());

    const updateToday = () => {
      const now = new Date();
      const newTodayKey = formatDateKey(now);
      setTodayKey(newTodayKey);

      const dayChanged = newTodayKey !== previousKey;
      previousKey = newTodayKey;

      if (dayChanged) {
        // New day: refresh reminders and sync so yesterday's routine tasks are
        // purged and today's fresh set is created.
        checkReminders(appDataRef.current);
        if (appDataRef.current.sync?.enabled) {
          syncNow(appDataRef.current, applySyncResult).catch(() => {});
        }
      }

      // Determine time until next midnight
      const tomorrow = new Date(now);
      tomorrow.setDate(now.getDate() + 1);
      tomorrow.setHours(0, 0, 1, 0); // 12:00:01 AM
      const msUntilMidnight = tomorrow.getTime() - now.getTime();

      return setTimeout(updateToday, msUntilMidnight);
    };

    const timer = updateToday();
    return () => clearTimeout(timer);
  }, [applySyncResult]);

  // --- Resizing ---
  const [isResizing, setIsResizing] = useState(false);
  const widthRef = useRef(320);
  const [sidebarWidth, setSidebarWidth] = useState(320);

  useEffect(() => {
    if (loaded && appData.sidebarWidth) {
      setSidebarWidth(appData.sidebarWidth);
      widthRef.current = appData.sidebarWidth;
    }
  }, [loaded, appData.sidebarWidth]);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      e.preventDefault();
      const newWidth = window.innerWidth - e.clientX;
      const clampedWidth = Math.max(280, Math.min(newWidth, 800));
      widthRef.current = clampedWidth;
      setSidebarWidth(clampedWidth);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      const finalWidth = widthRef.current;
      setAppData(current => {
        const newData = { ...current, sidebarWidth: finalWidth };
        persistData(newData);
        return newData;
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  // --- Calendar Navigation ---
  const handlePrevMonth = useCallback(() => setCurrentDate(prev => subMonths(prev, 1)), []);
  const handleNextMonth = useCallback(() => setCurrentDate(prev => addMonths(prev, 1)), []);
  const handleJumpToday = useCallback(() => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDate(now);
  }, []);

  // --- Event Handling ---
  const handleDayClick = useCallback((date: Date) => {
    setSelectedDate(date);
    setIsModalOpen(true);
  }, []);

  const handleJumpToDate = useCallback((date: Date) => {
    setCurrentDate(date);
    setSelectedDate(date);
  }, []);

  const handleSaveEvent = useCallback((dateKey: string, event: EventItem) => {
    setAppData(current => {
      const currentEvents = current.events[dateKey] || [];
      const idx = currentEvents.findIndex(e => e.id === event.id);
      const newList = idx >= 0
        ? currentEvents.map((e, i) => i === idx ? event : e)
        : [...currentEvents, event];
      const newData = { ...current, events: { ...current.events, [dateKey]: newList } };
      persistData(newData);
      return newData;
    });
  }, []);

  const handleDeleteEvent = useCallback((dateKey: string, eventId: string) => {
    setAppData(current => {
      const newList = (current.events[dateKey] || []).filter(e => e.id !== eventId);
      const newEvents = { ...current.events, [dateKey]: newList };
      if (newList.length === 0) delete newEvents[dateKey];
      const newData = { ...current, events: newEvents };
      persistData(newData);
      return newData;
    });
  }, []);

  const handleSaveMonthlyEvent = useCallback((event: MonthlyEventItem) => {
    setAppData(current => {
      const existing = current.monthlyEvents.findIndex(m => m.id === event.id);
      const newList = existing >= 0
        ? current.monthlyEvents.map((m, i) => i === existing ? event : m)
        : [...current.monthlyEvents, event];
      const newData = { ...current, monthlyEvents: newList };
      persistData(newData);
      return newData;
    });
  }, []);

  const handleDeleteMonthlyEvent = useCallback((eventId: string, deleteAll: boolean, dateKey?: string) => {
    setAppData(current => {
      let newMonthlyEvents: MonthlyEventItem[];
      if (deleteAll) {
        newMonthlyEvents = current.monthlyEvents.filter(m => m.id !== eventId);
      } else if (dateKey) {
        // Add exception for this specific date (once)
        newMonthlyEvents = current.monthlyEvents.map(m =>
          m.id === eventId && !m.exceptions.includes(dateKey)
            ? { ...m, exceptions: [...m.exceptions, dateKey] }
            : m
        );
      } else {
        newMonthlyEvents = current.monthlyEvents;
      }
      const newData = { ...current, monthlyEvents: newMonthlyEvents };
      persistData(newData);
      return newData;
    });
  }, []);

  const handleUpdateNotes = useCallback((newNotes: string) => {
    setAppData(current => {
      const newData = { ...current, notes: newNotes };
      persistData(newData);
      return newData;
    });
  }, []);

  const handleUpdateNoteFiles = useCallback((files: NoteFile[]) => {
    setAppData(current => {
      const newData = { ...current, noteFiles: files };
      persistData(newData);
      return newData;
    });
  }, []);

  const handleUpdateDailyTasks = useCallback((tasks: DailyTask[]) => {
    setAppData(current => {
      const newData = { ...current, dailyTasks: tasks };
      persistData(newData);
      return newData;
    });
  }, []);

  const handleUpdateDailyTaskLogs = useCallback((logs: DailyTaskLog[]) => {
    setAppData(current => {
      const newData = { ...current, dailyTaskLogs: logs };
      persistData(newData);
      return newData;
    });
  }, []);

  const handleUpdateTodoDay = useCallback((todos: TodoDayItem[]) => {
    setAppData(current => {
      const newData = { ...current, todoDayTasks: todos };
      persistData(newData);
      return newData;
    });
  }, []);

  const handleClearCompletedTodos = useCallback(() => {
    setAppData(current => {
      const newData = { ...current, todoDayTasks: current.todoDayTasks.filter(t => !t.completed) };
      persistData(newData);
      return newData;
    });
  }, []);

  const handleUpdateProjects = useCallback((projects: ProjectItem[]) => {
    setAppData(current => {
      const newData = { ...current, projects };
      persistData(newData);
      return newData;
    });
  }, []);

  const handleDeletePastEvents = useCallback(() => {
    const todayStr = formatDateKey(new Date());
    setAppData(current => {
      const newEvents: typeof current.events = {};
      Object.entries(current.events).forEach(([dateKey, evts]) => {
        if (dateKey >= todayStr) newEvents[dateKey] = evts;
      });
      const newData = { ...current, events: newEvents };
      persistData(newData);
      return newData;
    });
  }, []);

  const handleTogglePanel = useCallback((panel: 'NOTES' | 'EVENTS' | 'TASKS' | 'TODAY' | 'PROJECTS' | 'SYNC') => {
    setActivePanel(current => current === panel ? null : panel);
  }, []);

  // --- Keyboard Shortcuts ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isModalOpen && e.key === 'Escape') {
        setIsModalOpen(false);
        return;
      }
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName) && e.key !== 'Escape') return;

      switch (e.key) {
        case 'ArrowLeft': handlePrevMonth(); break;
        case 'ArrowRight': handleNextMonth(); break;
        case 't': case 'T': handleJumpToday(); break;
        case 'f': case 'F':
          if (e.ctrlKey || e.metaKey) { e.preventDefault(); handleTogglePanel('NOTES'); }
          break;
        case 'n': case 'N':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const target = selectedDate || new Date();
            setSelectedDate(target);
            setIsModalOpen(true);
          }
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, selectedDate, handlePrevMonth, handleNextMonth, handleJumpToday, handleTogglePanel]);

  // --- Render Optimization ---
  const calendarDays = useMemo(() => getCalendarDays(currentDate), [currentDate]);
  const weekDays = useMemo(() => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], []);

  if (!loaded) return (
    <div className="h-screen w-screen bg-neutral-950 flex items-center justify-center text-white/20 font-light tracking-widest">
      LOADING
    </div>
  );

  return (
    <div className="flex h-screen w-screen bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-slate-900 via-[#0a0a0a] to-black overflow-hidden selection:bg-blue-500/30 relative">

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          currentDate={currentDate}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
          onJumpToday={handleJumpToday}
          activePanel={activePanel}
          onTogglePanel={handleTogglePanel}
          syncEnabled={!!appData.sync?.enabled}
          syncStatus={syncStatus}
        />

        <div className="flex-1 overflow-y-auto p-2 sm:p-4 md:p-6 scroll-smooth">
          <div className="h-full flex flex-col max-w-7xl mx-auto">

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2 md:gap-4 mb-1 md:mb-2 px-1">
              {weekDays.map(day => (
                <div key={day} className="text-white/30 text-[10px] sm:text-xs md:text-sm font-medium uppercase tracking-wider pl-1">
                  <span className="hidden sm:inline">{day}</span>
                  <span className="inline sm:hidden">{day.charAt(0)}</span>
                </div>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="flex-1 grid grid-cols-7 gap-1 sm:gap-2 md:gap-4 auto-rows-fr max-h-[26rem] sm:max-h-none pb-2 md:pb-6">
              {calendarDays.map((date) => {
                const dateKey = formatDateKey(date);
                const events = appData.events[dateKey] || EMPTY_EVENTS;
                const isCurrentMonth = isSameMonth(date, currentDate);
                const isSelected = selectedDate ? isSameDay(date, selectedDate) : false;
                const isTodayDate = dateKey === todayKey;

                return (
                  <DayTile
                    key={dateKey}
                    date={date}
                    events={events}
                    monthlyEvents={appData.monthlyEvents || EMPTY_MONTHLY}
                    isCurrentMonth={isCurrentMonth}
                    isSelected={isSelected}
                    isToday={isTodayDate}
                    onClick={handleDayClick}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Side panels */}
      <motion.div 
        className={twMerge(
          "border-l border-white/10",
          isCompact
            ? "absolute right-0 bottom-0 z-40 bg-[#0c0c0c]"
            : "relative h-full shrink-0 z-50 bg-black/40 backdrop-blur-md"
        )}
        style={isCompact ? { top: COMPACT_HEADER_HEIGHT } : undefined}
        initial={{ width: 0 }}
        animate={{ width: activePanel !== null ? (isCompact ? '100vw' : sidebarWidth) : 0 }}
        transition={isResizing ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 30 }}
      >
        {activePanel && !isCompact && (
          <div
            className="absolute left-0 top-0 bottom-0 w-2 -ml-1 cursor-col-resize z-50 hover:bg-white/10 transition-colors"
            onMouseDown={(e) => { e.preventDefault(); setIsResizing(true); }}
            title="Resize sidebar"
          />
        )}
        <EventsPanel
          isOpen={activePanel === 'EVENTS'}
          events={appData.events}
          monthlyEvents={appData.monthlyEvents || []}
          onSelectDate={handleJumpToDate}
          onClose={() => setActivePanel(null)}
          onDeletePastEvents={handleDeletePastEvents}
        />
        <ProjectsPanel
          isOpen={activePanel === 'PROJECTS'}
          projects={appData.projects || []}
          onUpdateProjects={handleUpdateProjects}
          onClose={() => setActivePanel(null)}
        />
        <DailyTasksPanel
          isOpen={activePanel === 'TASKS'}
          tasks={appData.dailyTasks || []}
          logs={appData.dailyTaskLogs || []}
          todayKey={todayKey}
          onUpdateTasks={handleUpdateDailyTasks}
          onUpdateLogs={handleUpdateDailyTaskLogs}
          onClose={() => setActivePanel(null)}
        />
        <TodoDayPanel
          isOpen={activePanel === 'TODAY'}
          todos={appData.todoDayTasks || []}
          onUpdateTodos={handleUpdateTodoDay}
          onClearCompleted={handleClearCompletedTodos}
          onClose={() => setActivePanel(null)}
        />
        <NotesPanel
          isOpen={activePanel === 'NOTES'}
          notes={appData.notes}
          noteFiles={appData.noteFiles || []}
          onUpdate={handleUpdateNotes}
          onUpdateNoteFiles={handleUpdateNoteFiles}
          onClose={() => setActivePanel(null)}
        />
        <SyncPanel
          isOpen={activePanel === 'SYNC'}
          settings={appData.sync ?? defaultData.sync!}
          status={syncStatus}
          statusMessage={syncMessage}
          lastSyncAt={lastSyncAt}
          onUpdateSettings={handleUpdateSyncSettings}
          onSyncNow={handleSyncNow}
          onClose={() => setActivePanel(null)}
        />
      </motion.div>

      <EventModal
        isOpen={isModalOpen}
        date={selectedDate}
        events={selectedDate ? (appData.events[formatDateKey(selectedDate)] || []) : []}
        monthlyEvents={appData.monthlyEvents || []}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveEvent}
        onDelete={handleDeleteEvent}
        onSaveMonthly={handleSaveMonthlyEvent}
        onDeleteMonthly={handleDeleteMonthlyEvent}
      />
    </div>
  );
}

export default App;