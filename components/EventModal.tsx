import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trash2, Calendar as CalIcon, Type, AlignLeft, Plus, ChevronLeft, Edit2, Palette, Clock, RefreshCw, Bell, ChevronDown } from 'lucide-react';
import { EventItem, MonthlyEventItem, EventColor, EVENT_COLORS, COLOR_THEMES } from '../types';
import { formatDateKey } from '../lib/date';
import { v4 as uuidv4 } from 'uuid';
import { twMerge } from 'tailwind-merge';

interface EventModalProps {
  isOpen: boolean;
  date: Date | null;
  events: EventItem[];
  monthlyEvents: MonthlyEventItem[];
  onClose: () => void;
  onSave: (dateKey: string, event: EventItem) => void;
  onDelete: (dateKey: string, eventId: string) => void;
  onSaveMonthly: (event: MonthlyEventItem) => void;
  onDeleteMonthly: (eventId: string, deleteAll: boolean, dateKey?: string) => void;
}

type ViewMode = 'LIST' | 'FORM';

// Merged display item for the list view
type MergedEvent = 
  | { kind: 'regular'; event: EventItem }
  | { kind: 'monthly'; event: MonthlyEventItem };

export const EventModal: React.FC<EventModalProps> = ({
  isOpen,
  date,
  events,
  monthlyEvents,
  onClose,
  onSave,
  onDelete,
  onSaveMonthly,
  onDeleteMonthly,
}) => {
  const [view, setView] = useState<ViewMode>('LIST');
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editingKind, setEditingKind] = useState<'regular' | 'monthly'>('regular');

  // Form State
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState<EventColor>('blue');
  const [isMonthly, setIsMonthly] = useState(false);
  const [reminderDays, setReminderDays] = useState<number | undefined>(undefined);
  const [showReminderMenu, setShowReminderMenu] = useState(false);

  const titleInputRef = useRef<HTMLInputElement>(null);
  const reminderRef = useRef<HTMLDivElement>(null);

  // Get monthly events that apply to this date (by day of month), excluding exceptions
  const applicableMonthlyEvents: MonthlyEventItem[] = date
    ? monthlyEvents.filter(me => {
        const dayMatches = me.dayOfMonth === date.getDate();
        const dateKey = formatDateKey(date);
        const notExcepted = !me.exceptions.includes(dateKey);
        return dayMatches && notExcepted;
      })
    : [];

  const allEvents: MergedEvent[] = [
    ...events.map(e => ({ kind: 'regular' as const, event: e })),
    ...applicableMonthlyEvents.map(e => ({ kind: 'monthly' as const, event: e })),
  ].sort((a, b) => {
    const ta = a.event.time || '';
    const tb = b.event.time || '';
    if (!ta && !tb) return 0;
    if (!ta) return 1;
    if (!tb) return -1;
    return ta.localeCompare(tb);
  });

  useEffect(() => {
    if (isOpen) {
      if (allEvents.length === 0) {
        setView('FORM');
        resetForm();
      } else {
        setView('LIST');
      }
    }
  }, [isOpen, date]);

  // Close reminder menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (reminderRef.current && !reminderRef.current.contains(e.target as Node)) {
        setShowReminderMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const resetForm = () => {
    setTitle('');
    setTime('');
    setDescription('');
    setColor('blue');
    setEditingEventId(null);
    setEditingKind('regular');
    setIsMonthly(false);
    setReminderDays(undefined);
    setShowReminderMenu(false);
  };

  const startEditRegular = (event: EventItem) => {
    setTitle(event.title);
    setTime(event.time || '');
    setDescription(event.description || '');
    setColor(event.color || 'blue');
    setReminderDays(event.reminderDays);
    setEditingEventId(event.id);
    setEditingKind('regular');
    setIsMonthly(false);
    setView('FORM');
  };

  const startEditMonthly = (event: MonthlyEventItem) => {
    setTitle(event.title);
    setTime(event.time || '');
    setDescription(event.description || '');
    setColor(event.color || 'blue');
    setReminderDays(event.reminderDays);
    setEditingEventId(event.id);
    setEditingKind('monthly');
    setIsMonthly(true);
    setView('FORM');
  };

  const startAdd = () => {
    resetForm();
    setView('FORM');
  };

  useEffect(() => {
    if (isOpen && view === 'FORM') {
      setTimeout(() => titleInputRef.current?.focus(), 100);
    }
  }, [view, isOpen]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!title.trim() || !date) return;

    if (isMonthly) {
      const monthlyEvent: MonthlyEventItem = {
        id: (editingKind === 'monthly' && editingEventId) ? editingEventId : uuidv4(),
        title: title.trim(),
        description: description.trim() || undefined,
        time: time.trim() || undefined,
        color,
        dayOfMonth: date.getDate(),
        reminderDays,
        exceptions: editingKind === 'monthly' && editingEventId
          ? (monthlyEvents.find(m => m.id === editingEventId)?.exceptions || [])
          : [],
      };
      onSaveMonthly(monthlyEvent);
    } else {
      const newEvent: EventItem = {
        id: (editingKind === 'regular' && editingEventId) ? editingEventId : uuidv4(),
        title: title.trim(),
        description: description.trim() || undefined,
        time: time.trim() || undefined,
        color,
        reminderDays,
      };
      onSave(formatDateKey(date), newEvent);
    }
    onClose();
  };

  const handleDeleteRegular = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (date && window.confirm('Delete this event?')) {
      onDelete(formatDateKey(date), id);
    }
  };

  const handleDeleteMonthlyPrompt = (e: React.MouseEvent, event: MonthlyEventItem) => {
    e.stopPropagation();
    if (!date) return;
    const choice = window.confirm(
      `"${event.title}" is a monthly recurring event.\n\nClick OK to delete ALL instances.\nClick Cancel to delete only this date (${date.toLocaleDateString()}).`
    );
    onDeleteMonthly(event.id, choice, formatDateKey(date));
  };

  const handleDeleteCurrentForm = () => {
    if (!date || !editingEventId) return;
    if (editingKind === 'monthly') {
      const event = monthlyEvents.find(m => m.id === editingEventId);
      if (!event) return;
      const choice = window.confirm(
        `"${event.title}" is a monthly recurring event.\n\nClick OK to delete ALL instances.\nClick Cancel to delete only this date (${date.toLocaleDateString()}).`
      );
      onDeleteMonthly(editingEventId, choice, formatDateKey(date));
    } else {
      if (window.confirm('Delete this event?')) {
        onDelete(formatDateKey(date), editingEventId);
      }
    }
    setView('LIST');
    resetForm();
  };

  if (!isOpen || !date) return null;

  const reminderLabel = reminderDays === undefined
    ? 'Reminder'
    : reminderDays === 1 ? '1 day before' : `${reminderDays} days before`;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Modal Content */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          className="relative w-full max-w-md bg-[#1a1a1a] border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-white/5 bg-white/5 shrink-0 z-10">
            <div className="flex items-center gap-3 text-white/80">
              {view === 'FORM' && allEvents.length > 0 && (
                <button
                  onClick={() => setView('LIST')}
                  className="mr-1 p-1 -ml-2 hover:bg-white/10 rounded-full text-white/50 hover:text-white transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              <CalIcon className="w-5 h-5" />
              <h2 className="text-lg font-medium tracking-wide">
                {view === 'LIST'
                  ? date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
                  : (editingEventId ? 'Edit Event' : 'Add Event')}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/50 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* VIEW: LIST */}
          {view === 'LIST' && (
            <div className="flex flex-col h-full overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4 space-y-3 relative z-0">
                {allEvents.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-40 text-white/30 text-sm italic">
                    No events for this day.
                  </div>
                ) : (
                  allEvents.map(item => {
                    const theme = COLOR_THEMES[item.event.color || 'blue'];
                    const isMonthlyItem = item.kind === 'monthly';
                    return (
                      <motion.div
                        layout
                        key={item.event.id}
                        className="group relative rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/20 transition-all overflow-hidden"
                      >
                        <div
                          onClick={() => isMonthlyItem ? startEditMonthly(item.event as MonthlyEventItem) : startEditRegular(item.event as EventItem)}
                          className="flex items-start gap-4 p-4 pr-12 cursor-pointer w-full h-full"
                        >
                          <div className="flex flex-col items-center gap-1 pt-1">
                            <div className={twMerge("w-2 h-2 rounded-full", theme.dot, theme.shadow)} />
                            {item.event.time && <div className="h-full w-px bg-white/10 my-1" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start">
                              <div className="flex items-center gap-1.5">
                                <h4 className={twMerge("font-medium truncate pr-2", theme.text)}>{item.event.title}</h4>
                                {isMonthlyItem && (
                                  <span title="Monthly recurring" className="text-white/30">
                                    <RefreshCw className="w-3 h-3" />
                                  </span>
                                )}
                              </div>
                              {item.event.time && (
                                <span className={twMerge("text-xs font-mono px-2 py-0.5 rounded-md", theme.badge)}>
                                  {item.event.time}
                                </span>
                              )}
                            </div>
                            {item.event.description && (
                              <p className="text-sm text-white/50 mt-1 line-clamp-2 leading-relaxed">
                                {item.event.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Delete button */}
                        <div className="absolute right-2 top-2 z-20 flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={(e) => isMonthlyItem
                              ? handleDeleteMonthlyPrompt(e, item.event as MonthlyEventItem)
                              : handleDeleteRegular(e, item.event.id)
                            }
                            className="p-2 text-white/30 hover:text-red-400 hover:bg-white/10 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <div className="p-2 text-white/10 group-hover:text-white/30 transition-colors hidden md:block pointer-events-none">
                            <Edit2 className="w-4 h-4" />
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </div>

              <div className="p-4 border-t border-white/5 bg-white/[0.02]">
                <button
                  onClick={startAdd}
                  className="w-full py-3 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-200 hover:text-blue-100 transition-all flex items-center justify-center gap-2 font-medium"
                >
                  <Plus className="w-4 h-4" />
                  Add New Event
                </button>
              </div>
            </div>
          )}

          {/* VIEW: FORM */}
          {view === 'FORM' && (
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-y-auto">
              <div className="p-6 space-y-5 flex-1">
                {/* Title */}
                <div className="group relative">
                  <Type className="absolute left-3 top-3 w-5 h-5 text-white/30 group-focus-within:text-blue-400 transition-colors" />
                  <input
                    ref={titleInputRef}
                    type="text"
                    placeholder="Event Title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-white placeholder-white/20 focus:outline-none focus:border-blue-500/50 focus:bg-white/10 transition-all"
                    required
                  />
                </div>

                {/* Description */}
                <div className="group relative">
                  <AlignLeft className="absolute left-3 top-3 w-5 h-5 text-white/30 group-focus-within:text-blue-400 transition-colors" />
                  <textarea
                    placeholder="Notes or description..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-white placeholder-white/20 resize-none focus:outline-none focus:border-blue-500/50 focus:bg-white/10 transition-all"
                  />
                </div>

                {/* Color Selection */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-white/50 text-xs font-medium uppercase tracking-wider pl-1">
                    <Palette className="w-3.5 h-3.5" />
                    Color Code
                  </div>
                  <div className="flex items-center gap-3">
                    {EVENT_COLORS.map(c => {
                      const theme = COLOR_THEMES[c];
                      const isSelected = color === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setColor(c)}
                          className={twMerge(
                            "w-8 h-8 rounded-full transition-all flex items-center justify-center relative",
                            theme.dot,
                            theme.shadow,
                            isSelected ? "ring-2 ring-white ring-offset-2 ring-offset-[#1a1a1a] scale-110" : "opacity-60 hover:opacity-100 hover:scale-105"
                          )}
                          title={c.charAt(0).toUpperCase() + c.slice(1)}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Footer: Time pill + Monthly toggle + Reminder toggle */}
              <div className="px-6 pb-4 border-t border-white/5 pt-4 space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Time pill */}
                  <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-full px-3 py-1.5 flex-1 min-w-[140px]">
                    <Clock className="w-3.5 h-3.5 text-white/40 shrink-0" />
                    <input
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="bg-transparent text-white/80 text-sm outline-none w-full [color-scheme:dark]"
                    />
                  </div>

                  {/* Monthly toggle pill */}
                  <button
                    type="button"
                    onClick={() => setIsMonthly(v => !v)}
                    className={twMerge(
                      "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm border transition-all",
                      isMonthly
                        ? "bg-purple-500/20 border-purple-500/40 text-purple-300"
                        : "bg-white/5 border-white/10 text-white/50 hover:text-white hover:bg-white/10"
                    )}
                    title="Repeat monthly"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Monthly</span>
                  </button>

                  {/* Reminder pill */}
                  <div className="relative" ref={reminderRef}>
                    <button
                      type="button"
                      onClick={() => setShowReminderMenu(v => !v)}
                      className={twMerge(
                        "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm border transition-all",
                        reminderDays !== undefined
                          ? "bg-amber-500/20 border-amber-500/40 text-amber-300"
                          : "bg-white/5 border-white/10 text-white/50 hover:text-white hover:bg-white/10"
                      )}
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span className="max-w-[90px] truncate">{reminderLabel}</span>
                      <ChevronDown className="w-3 h-3 opacity-60" />
                    </button>

                    <AnimatePresence>
                      {showReminderMenu && (
                        <motion.div
                          initial={{ opacity: 0, y: -4, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -4, scale: 0.95 }}
                          className="absolute bottom-full mb-2 left-0 min-w-[140px] flex flex-col bg-[#222] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50 whitespace-nowrap"
                        >
                          {[undefined, 1, 2, 3].map((days) => (
                            <button
                              key={String(days)}
                              type="button"
                              onClick={() => { setReminderDays(days); setShowReminderMenu(false); }}
                              className={twMerge(
                                "w-full text-left px-4 py-2.5 text-sm hover:bg-white/10 transition-colors",
                                reminderDays === days ? "text-amber-300" : "text-white/70"
                              )}
                            >
                              {days === undefined ? 'No reminder' : days === 1 ? '1 day before' : `${days} days before`}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex items-center justify-between">
                  {editingEventId ? (
                    <button
                      type="button"
                      onClick={handleDeleteCurrentForm}
                      className="flex items-center gap-2 px-4 py-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-colors text-sm font-medium"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  ) : <div />}

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        if (allEvents.length > 0) setView('LIST');
                        else onClose();
                      }}
                      className="px-4 py-2 rounded-lg text-white/60 hover:text-white hover:bg-white/5 transition-colors text-sm font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20 transition-all text-sm font-medium"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};