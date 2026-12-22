import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, FileText, List, Minus, Maximize2, Minimize2, X, CheckSquare, Folder, Cloud, CloudOff } from 'lucide-react';
import { format, formatMonthYear } from '../lib/date';
import { twMerge } from 'tailwind-merge';
import logoMark from '../src-tauri/icons/128x128.png';

type PanelId = 'NOTES' | 'EVENTS' | 'TASKS' | 'TODAY' | 'PROJECTS' | 'SYNC';

interface TopBarProps {
  currentDate: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onJumpToday: () => void;
  activePanel: PanelId | null;
  onTogglePanel: (panel: Exclude<PanelId, null>) => void;
  syncEnabled: boolean;
  syncStatus: 'disabled' | 'idle' | 'syncing' | 'ok' | 'error';
}

export const TopBar: React.FC<TopBarProps> = ({
  currentDate,
  onPrevMonth,
  onNextMonth,
  onJumpToday,
  activePanel,
  onTogglePanel,
  syncEnabled,
  syncStatus,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const desktopBarRef = useRef<HTMLDivElement>(null);
  const [desktopBarTight, setDesktopBarTight] = useState(false);

  useEffect(() => {
    import('@tauri-apps/api/window').then(({ getCurrentWindow }) => {
      getCurrentWindow().isFullscreen().then(setIsFullscreen).catch(() => {});
    }).catch(() => {});
  }, []);

  // On desktop widths with an open sidebar (or a very wide sidebar), the full
  // labeled bar can run out of room. Collapse tab labels and month width to
  // keep the desktop bar clean instead of letting controls overlap.
  useEffect(() => {
    const el = desktopBarRef.current;
    if (!el) return;
    const update = () => {
      if (el.offsetParent !== null) setDesktopBarTight(el.clientWidth < 1330);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  const handleMinimize = () => {
    import('@tauri-apps/api/window').then(({ getCurrentWindow }) => {
      getCurrentWindow().minimize();
    }).catch(() => {});
  };

  const handleClose = () => {
    import('@tauri-apps/api/window').then(({ getCurrentWindow }) => {
      getCurrentWindow().hide();
    }).catch(() => {});
  };

  const handleFullscreen = () => {
    import('@tauri-apps/api/window').then(({ getCurrentWindow }) => {
      if (isFullscreen) {
        getCurrentWindow().setFullscreen(false);
        setIsFullscreen(false);
      } else {
        getCurrentWindow().setFullscreen(true);
        setIsFullscreen(true);
      }
    }).catch(() => {});
  };

  const shortMonth = format(currentDate, 'MMM yyyy');
  const compactTabs: Array<{ id: PanelId; label: string; title: string; Icon: typeof List; activeClass: string }> = [
    { id: 'EVENTS', label: 'Events', title: 'All Events List', Icon: List, activeClass: 'bg-white/10 border-white/20 text-white shadow-sm' },
    { id: 'PROJECTS', label: 'Projects', title: 'My Projects', Icon: Folder, activeClass: 'bg-purple-500/20 border-purple-500/30 text-purple-300 shadow-sm' },
    { id: 'TASKS', label: 'Routine', title: 'Daily Routine Checklist', Icon: CheckSquare, activeClass: 'bg-teal-500/20 border-teal-500/30 text-teal-300 shadow-sm' },
    { id: 'TODAY', label: 'Todo-day', title: 'To-Do Today Checklist', Icon: CheckSquare, activeClass: 'bg-indigo-500/20 border-indigo-500/30 text-indigo-300 shadow-sm' },
    { id: 'NOTES', label: 'Notes', title: 'Toggle Notes (Ctrl+F)', Icon: FileText, activeClass: 'bg-white/10 border-white/20 text-white shadow-sm' },
    {
      id: 'SYNC',
      label: 'Sync',
      title: syncEnabled ? `CalDAV Sync (${syncStatus})` : 'Set up CalDAV Sync',
      Icon: syncEnabled ? Cloud : CloudOff,
      activeClass: 'bg-sky-500/20 border-sky-500/30 text-sky-300 shadow-sm',
    },
  ];

  return (
    <>
      {/* Compact layout: below 1360px */}
      <div className="min-[1360px]:hidden relative z-50 shrink-0 border-b border-white/10 bg-white/[0.02] backdrop-blur-sm select-none">
        <div data-tauri-drag-region className="h-14 grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 sm:px-4">
          <div className="flex items-center gap-2 text-white/90 pointer-events-auto min-w-0 justify-self-start">
            <img
              src={logoMark}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="w-8 h-8 shrink-0 rounded-lg shadow-lg shadow-blue-500/20 select-none"
            />
            <span className="font-semibold tracking-tight text-base hidden min-[480px]:inline whitespace-nowrap">Calendue</span>
          </div>

          <div className="flex items-center justify-center gap-1 sm:gap-3 min-w-0 pointer-events-auto">
            <h2 className="hidden min-[340px]:block text-sm sm:text-base font-medium sm:font-light text-white whitespace-nowrap tabular-nums">
              <span className="sm:hidden">{shortMonth}</span>
              <span className="hidden sm:inline">{formatMonthYear(currentDate)}</span>
            </h2>

            <div className="flex items-center bg-white/5 rounded-lg p-0.5 border border-white/5 shrink-0">
              <button
                onClick={onPrevMonth}
                aria-label="Previous month"
                title="Previous month"
                className="p-1.5 hover:bg-white/10 rounded-md text-white/70 hover:text-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={onJumpToday}
                className="px-1.5 sm:px-2 py-1 text-[10px] sm:text-xs font-medium text-white/70 hover:text-white transition-colors"
              >
                Today
              </button>
              <button
                onClick={onNextMonth}
                aria-label="Next month"
                title="Next month"
                className="p-1.5 hover:bg-white/10 rounded-md text-white/70 hover:text-white transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-0 sm:gap-1 pointer-events-auto shrink-0 justify-self-end">
            <button
              onClick={handleMinimize}
              className="p-1 sm:p-2 text-white/40 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              title="Minimize"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              onClick={handleFullscreen}
              className="p-1 sm:p-2 text-white/40 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              title={isFullscreen ? "Windowed" : "Fullscreen"}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={handleClose}
              className="p-1 sm:p-2 text-white/40 hover:text-red-300 hover:bg-red-500/20 rounded-lg transition-colors"
              title="Close to Tray"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="h-12 grid grid-cols-6 gap-0.5 px-1 sm:px-3 border-t border-white/5">
          {compactTabs.map(({ id, label, title, Icon, activeClass }) => {
            const isActive = activePanel === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onTogglePanel(id)}
                title={title}
                aria-pressed={isActive}
                className={twMerge(
                  "relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 h-full min-w-0 px-0.5 sm:px-1 rounded-lg border text-[10px] sm:text-xs font-medium transition-colors",
                  isActive ? activeClass : "bg-transparent border-transparent text-white/50 hover:bg-white/5 hover:text-white"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate leading-none max-w-full">{label}</span>
                {id === 'SYNC' && syncEnabled && (
                  <span
                    className={twMerge(
                      "absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full",
                      syncStatus === 'ok' ? "bg-emerald-400"
                        : syncStatus === 'error' ? "bg-red-400"
                          : syncStatus === 'syncing' ? "bg-blue-400 animate-pulse"
                            : "bg-white/30"
                    )}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop layout: 1360px and wider, unchanged */}
      <div
        ref={desktopBarRef}
        data-tauri-drag-region
        className="hidden min-[1360px]:flex h-16 items-center justify-between px-2 sm:px-4 md:px-6 border-b border-white/10 bg-white/[0.02] backdrop-blur-sm shrink-0 select-none"
      >

      {/* Left: Branding & Date */}
      <div className="flex items-center gap-2 sm:gap-4 md:gap-6 pointer-events-none min-w-0">
        <div className="flex items-center gap-2 text-white/90 pointer-events-auto">
          <img
            src={logoMark}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="w-8 h-8 rounded-lg shadow-lg shadow-blue-500/20 select-none"
          />
          <span className="font-semibold tracking-tight text-lg hidden sm:inline">Calendue</span>
        </div>

        <div className="h-6 w-px bg-white/10 mx-2 hidden sm:block" />

        <div className="flex items-center gap-1 sm:gap-2 md:gap-4 pointer-events-auto">
          <h2 className={twMerge(
            "text-base sm:text-lg md:text-xl font-light text-white w-auto tabular-nums whitespace-nowrap hidden sm:block",
            !desktopBarTight && "md:w-32 lg:w-48"
          )}>
            {formatMonthYear(currentDate)}
          </h2>

          <div className="flex items-center bg-white/5 rounded-lg p-0.5 border border-white/5">
            <button
              onClick={onPrevMonth}
              className="p-1.5 hover:bg-white/10 rounded-md text-white/70 hover:text-white transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={onJumpToday}
              className="px-2 py-1 md:px-3 text-[10px] sm:text-xs font-medium text-white/70 hover:text-white transition-colors"
            >
              Today
            </button>
            <button
              onClick={onNextMonth}
              className="p-1.5 hover:bg-white/10 rounded-md text-white/70 hover:text-white transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1 sm:gap-2 md:gap-4 pointer-events-auto">

        {/* Panel Toggles */}
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={() => onTogglePanel('EVENTS')}
            className={twMerge(
              "flex items-center gap-1 md:gap-2 px-1.5 md:px-3 py-1 md:py-1.5 rounded-lg border transition-all",
              activePanel === 'EVENTS'
                ? "bg-white/10 border-white/20 text-white shadow-sm"
                : "bg-transparent border-transparent text-white/50 hover:bg-white/5 hover:text-white"
            )}
            title="All Events List"
          >
            <List className="w-4 h-4" />
            <span className={desktopBarTight ? "hidden" : "text-sm hidden lg:inline"}>Events</span>
          </button>

          <button
            onClick={() => onTogglePanel('PROJECTS')}
            className={twMerge(
              "flex items-center gap-1 md:gap-2 px-1.5 md:px-3 py-1 md:py-1.5 rounded-lg border transition-all",
              activePanel === 'PROJECTS'
                ? "bg-purple-500/20 border-purple-500/30 text-purple-300 shadow-sm"
                : "bg-transparent border-transparent text-white/50 hover:bg-white/5 hover:text-white"
            )}
            title="My Projects"
          >
            <Folder className="w-4 h-4" />
            <span className={desktopBarTight ? "hidden" : "text-sm hidden lg:inline"}>Projects</span>
          </button>

          <button
            onClick={() => onTogglePanel('TASKS')}
            className={twMerge(
              "flex items-center gap-1 md:gap-2 px-1.5 md:px-3 py-1 md:py-1.5 rounded-lg border transition-all",
              activePanel === 'TASKS'
                ? "bg-teal-500/20 border-teal-500/30 text-teal-300 shadow-sm"
                : "bg-transparent border-transparent text-white/50 hover:bg-white/5 hover:text-white"
            )}
            title="Daily Routine Checklist"
          >
            <CheckSquare className="w-4 h-4" />
            <span className={desktopBarTight ? "hidden" : "text-sm hidden lg:inline"}>Routine</span>
          </button>

          <button
            onClick={() => onTogglePanel('TODAY')}
            className={twMerge(
              "flex items-center gap-1 md:gap-2 px-1.5 md:px-3 py-1 md:py-1.5 rounded-lg border transition-all",
              activePanel === 'TODAY'
                ? "bg-indigo-500/20 border-indigo-500/30 text-indigo-300 shadow-sm"
                : "bg-transparent border-transparent text-white/50 hover:bg-white/5 hover:text-white"
            )}
            title="To-Do Today Checklist"
          >
            <CheckSquare className="w-4 h-4" />
            <span className={desktopBarTight ? "hidden" : "text-sm hidden lg:inline"}>Todo-day</span>
          </button>

          <button
            onClick={() => onTogglePanel('NOTES')}
            className={twMerge(
              "flex items-center gap-1 md:gap-2 px-1.5 md:px-3 py-1 md:py-1.5 rounded-lg border transition-all",
              activePanel === 'NOTES'
                ? "bg-white/10 border-white/20 text-white shadow-sm"
                : "bg-transparent border-transparent text-white/50 hover:bg-white/5 hover:text-white"
            )}
            title="Toggle Notes (Ctrl+F)"
          >
            <FileText className="w-4 h-4" />
            <span className={desktopBarTight ? "hidden" : "text-sm hidden lg:inline"}>Notes</span>
          </button>

          <button
            onClick={() => onTogglePanel('SYNC')}
            className={twMerge(
              "flex items-center gap-1 md:gap-2 px-1.5 md:px-3 py-1 md:py-1.5 rounded-lg border transition-all relative",
              activePanel === 'SYNC'
                ? "bg-sky-500/20 border-sky-500/30 text-sky-300 shadow-sm"
                : "bg-transparent border-transparent text-white/50 hover:bg-white/5 hover:text-white"
            )}
            title={syncEnabled ? `CalDAV Sync (${syncStatus})` : 'Set up CalDAV Sync'}
          >
            {syncEnabled ? <Cloud className="w-4 h-4" /> : <CloudOff className="w-4 h-4" />}
            {syncEnabled && (
              <span
                className={twMerge(
                  "absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full",
                  syncStatus === 'ok' ? "bg-emerald-400"
                    : syncStatus === 'error' ? "bg-red-400"
                      : syncStatus === 'syncing' ? "bg-blue-400 animate-pulse"
                        : "bg-white/30"
                )}
              />
            )}
            <span className={desktopBarTight ? "hidden" : "text-sm hidden lg:inline"}>Sync</span>
          </button>
        </div>

        <div className="h-6 w-px bg-white/10" />

        {/* Window Controls */}
        <div className="flex items-center gap-0.5 sm:gap-2">
          <button
            onClick={handleMinimize}
            className="p-2 text-white/40 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            title="Minimize"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            onClick={handleFullscreen}
            className="p-2 text-white/40 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            title={isFullscreen ? "Windowed" : "Fullscreen"}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            onClick={handleClose}
            className="p-2 text-white/40 hover:text-white hover:bg-red-500/20 rounded-lg transition-colors"
            title="Close to Tray"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
      </div>
    </>
  );
};