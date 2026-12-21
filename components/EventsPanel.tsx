import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, Calendar, Clock, Trash2, RefreshCw } from 'lucide-react';
import { EventItem, MonthlyEventItem, COLOR_THEMES } from '../types';
import { formatDateKey, isToday, parseISO, format as fnsFormat } from '../lib/date';
import { twMerge } from 'tailwind-merge';

interface EventsPanelProps {
  isOpen: boolean;
  events: Record<string, EventItem[]>;
  monthlyEvents: MonthlyEventItem[];
  onClose: () => void;
  onSelectDate: (date: Date) => void;
  onDeletePastEvents: () => void;
}

const EventsPanelComponent: React.FC<EventsPanelProps> = ({
  isOpen,
  events,
  monthlyEvents,
  onClose,
  onSelectDate,
  onDeletePastEvents,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const todayStr = formatDateKey(new Date());

  // Get all dates that actually have events, sorted chronologically
  const sortedDates = useMemo(() => {
    return Object.keys(events)
      .filter(dateKey => events[dateKey] && events[dateKey].length > 0)
      .sort((a, b) => a.localeCompare(b));
  }, [events]);

  const hasPastEvents = useMemo(() => {
    return sortedDates.some(d => d < todayStr);
  }, [sortedDates, todayStr]);

  const handleDeletePast = () => {
    if (confirmDelete) {
      onDeletePastEvents();
      setConfirmDelete(false);
    } else {
      setConfirmDelete(true);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isOpen ? 1 : 0 }}
      style={{ zIndex: isOpen ? 10 : 0, pointerEvents: isOpen ? 'auto' : 'none' }}
      transition={isOpen ? { duration: 0.18, ease: 'easeOut' } : { duration: 0 }}
      className="absolute inset-0 flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between p-4 border-b border-white/5 shrink-0">
        <h3 className="text-white/80 font-medium tracking-wide text-sm flex items-center gap-2">
          <Calendar className="w-4 h-4 text-blue-400" />
          All Events
        </h3>
        <button
          onClick={onClose}
          className="p-1 hover:bg-white/10 rounded text-white/50 hover:text-white transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Monthly events summary strip */}
      {monthlyEvents.length > 0 && (
        <div className="px-4 py-3 border-b border-white/5 bg-purple-500/5 shrink-0 flex flex-col gap-2 overflow-y-auto max-h-40">
          <div className="flex items-center justify-between text-purple-300/70 text-[11px] font-semibold uppercase tracking-wider">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-3 h-3" />
              Recurring
            </div>
          </div>
          <div className="space-y-1.5">
            {monthlyEvents.map(m => {
              const suffix = ['th', 'st', 'nd', 'rd'][(m.dayOfMonth > 3 && m.dayOfMonth < 21) || m.dayOfMonth % 10 > 3 ? 0 : m.dayOfMonth % 10];
              return (
                <div key={m.id} className="flex justify-between items-center text-xs">
                  <span className="text-white/80">{m.title}</span>
                  <span className="text-purple-300/60 font-mono">{m.dayOfMonth}{suffix}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {sortedDates.length === 0 ? (
          <div className="text-white/30 text-sm text-center italic mt-10">
            No events found.
          </div>
        ) : (
          sortedDates.map(dateKey => {
            const dateEvents = events[dateKey];
            const dateObj = parseISO(dateKey);
            const isDayToday = isToday(dateObj);
            const isPast = dateKey < todayStr;

            return (
              <div key={dateKey} className="space-y-2">
                <div
                  onClick={() => onSelectDate(dateObj)}
                  className={twMerge(
                    "sticky top-0 z-10 bg-[#0a0a0a]/95 backdrop-blur-md py-1 border-b border-white/5 flex items-baseline justify-between cursor-pointer hover:text-blue-400 transition-colors group",
                    isPast && "opacity-50"
                  )}
                >
                  <h4 className={twMerge(
                    "font-medium text-sm",
                    isDayToday ? "text-blue-400" : "text-white/70 group-hover:text-blue-400"
                  )}>
                    {isDayToday ? "Today" : fnsFormat(dateObj, 'EEE, MMM d')}
                  </h4>
                  <span className="text-[10px] text-white/30 font-mono">
                    {fnsFormat(dateObj, 'yyyy')}
                  </span>
                </div>

                <div className={twMerge("space-y-2 pl-2 border-l border-white/5", isPast && "opacity-50")}>
                  {dateEvents.map(event => {
                    const theme = COLOR_THEMES[event.color || 'blue'];
                    return (
                      <div
                        key={event.id}
                        className="group/item relative p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
                        onClick={() => onSelectDate(dateObj)}
                      >
                        <div className="flex items-start gap-2">
                          <div className={twMerge("w-2 h-2 rounded-full mt-1.5 shrink-0", theme.dot, theme.shadow)} />
                          <div className="min-w-0 flex-1">
                            <p className={twMerge("text-sm font-medium truncate", theme.text)}>{event.title}</p>
                            {event.time && (
                              <div className="flex items-center gap-1 mt-0.5">
                                <Clock className="w-3 h-3 text-white/30" />
                                <span className={twMerge("text-[10px] font-mono", theme.text)}>{event.time}</span>
                              </div>
                            )}
                            {event.description && (
                              <p className="text-xs text-white/40 mt-1 line-clamp-1 truncate">{event.description}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Delete past events footer */}
      {hasPastEvents && (
        <div className="p-3 border-t border-white/5 bg-white/[0.02] shrink-0">
          <AnimatePresence mode="wait">
            {confirmDelete ? (
              <motion.div
                key="confirm"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2"
              >
                <span className="text-xs text-white/50 flex-1">Delete all past events?</span>
                <button
                  onClick={handleDeletePast}
                  className="px-3 py-1.5 rounded-lg bg-red-500/20 border border-red-500/30 text-red-300 text-xs hover:bg-red-500/30 transition-colors"
                >
                  Confirm
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/50 text-xs hover:bg-white/10 transition-colors"
                >
                  Cancel
                </button>
              </motion.div>
            ) : (
              <motion.button
                key="btn"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={handleDeletePast}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-all text-xs border border-transparent hover:border-red-500/20"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Past Events
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
};

export const EventsPanel = React.memo(EventsPanelComponent);