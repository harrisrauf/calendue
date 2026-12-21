import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, CheckSquare, Plus, Trash2, Check, X, BarChart2, Star } from 'lucide-react';
import { DailyTask, DailyTaskLog } from '../types';
import { formatDateKey } from '../lib/date';
import { v4 as uuidv4 } from 'uuid';
import { twMerge } from 'tailwind-merge';

interface DailyTasksPanelProps {
  isOpen: boolean;
  tasks: DailyTask[];
  logs: DailyTaskLog[];
  todayKey: string;
  onUpdateTasks: (tasks: DailyTask[]) => void;
  onUpdateLogs: (logs: DailyTaskLog[]) => void;
  onClose: () => void;
}

function getGrade(pct: number): { letter: string; color: string } {
  if (pct >= 90) return { letter: 'A', color: 'text-emerald-400' };
  if (pct >= 75) return { letter: 'B', color: 'text-blue-400' };
  if (pct >= 60) return { letter: 'C', color: 'text-amber-400' };
  if (pct >= 40) return { letter: 'D', color: 'text-orange-400' };
  return { letter: 'F', color: 'text-red-400' };
}

function getLast7Days(): string[] {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(formatDateKey(d));
  }
  return days;
}

const DailyTasksPanelComponent: React.FC<DailyTasksPanelProps> = ({
  isOpen,
  tasks,
  logs,
  todayKey,
  onUpdateTasks,
  onUpdateLogs,
  onClose,
}) => {
  const [view, setView] = useState<'checklist' | 'report'>('checklist');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [addingTask, setAddingTask] = useState(false);

  const todayLog = useMemo(() => logs.find(l => l.date === todayKey) || { date: todayKey, completedIds: [] }, [logs, todayKey]);

  const toggleTask = (taskId: string) => {
    const completedIds = todayLog.completedIds.includes(taskId)
      ? todayLog.completedIds.filter(id => id !== taskId)
      : [...todayLog.completedIds, taskId];
    const newLog: DailyTaskLog = { date: todayKey, completedIds };
    const filtered = logs.filter(l => l.date !== todayKey);
    onUpdateLogs([...filtered, newLog]);
  };

  const addTask = () => {
    if (!newTaskTitle.trim()) return;
    const newTask: DailyTask = {
      id: uuidv4(),
      title: newTaskTitle.trim(),
      order: tasks.length,
    };
    onUpdateTasks([...tasks, newTask]);
    setNewTaskTitle('');
    setAddingTask(false);
  };

  const deleteTask = (id: string) => {
    onUpdateTasks(tasks.filter(t => t.id !== id));
    // Remove from all logs too
    const updatedLogs = logs.map(l => ({
      ...l,
      completedIds: l.completedIds.filter(cid => cid !== id),
    }));
    onUpdateLogs(updatedLogs);
  };

  // Weekly report logic grouped in useMemo
  const { weeklyData, grade, completedToday, totalToday, totalCompleted, totalSlots, weeklyPct } = useMemo(() => {
    const l7 = getLast7Days();
    const logMap = new Map(logs.map(l => [l.date, l]));
    
    const wData = l7.map(dateKey => {
      const log = logMap.get(dateKey);
      const completedIds = log?.completedIds || [];
      const completed = tasks.filter(t => completedIds.includes(t.id));
      const missed = tasks.filter(t => !completedIds.includes(t.id));
      const pct = tasks.length > 0 ? Math.round((completed.length / tasks.length) * 100) : 0;
      return { dateKey, completed, missed, pct };
    });

    const tSlots = l7.length * tasks.length;
    const tComp = wData.reduce((sum, d) => sum + d.completed.length, 0);
    const wPct = tSlots > 0 ? Math.round((tComp / tSlots) * 100) : 0;

    const todayLogMemo = logMap.get(todayKey) || { date: todayKey, completedIds: [] };
    const compTdy = todayLogMemo.completedIds.filter(id => tasks.some(t => t.id === id)).length;

    return {
      weeklyData: wData,
      totalSlots: tSlots,
      totalCompleted: tComp,
      weeklyPct: wPct,
      grade: getGrade(wPct),
      completedToday: compTdy,
      totalToday: tasks.length,
      last7Days: l7,
    };
  }, [logs, tasks, todayKey]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: isOpen ? 1 : 0 }}
      style={{ zIndex: isOpen ? 10 : 0, pointerEvents: isOpen ? 'auto' : 'none' }}
      transition={isOpen ? { duration: 0.18, ease: 'easeOut' } : { duration: 0 }}
      className="absolute inset-0 flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/5 shrink-0">
        <h3 className="text-white/80 font-medium tracking-wide text-sm flex items-center gap-2">
          <CheckSquare className="w-4 h-4 text-teal-400" />
          Daily Routine
        </h3>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setView(v => v === 'checklist' ? 'report' : 'checklist')}
            className={twMerge(
              "p-1.5 rounded-lg transition-colors text-sm",
              view === 'report' ? "text-teal-400 bg-teal-400/10" : "text-white/40 hover:text-white hover:bg-white/10"
            )}
            title="Weekly Report"
          >
            <BarChart2 className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded text-white/50 hover:text-white transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Today's progress strip */}
      <div className="px-4 py-2.5 border-b border-white/5 bg-teal-500/5 shrink-0">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-white/50">Today's Progress</span>
          <span className="text-xs font-mono text-teal-300">{completedToday}/{totalToday}</span>
        </div>
        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: totalToday > 0 ? `${(completedToday / totalToday) * 100}%` : '0%' }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* CHECKLIST VIEW */}
        {view === 'checklist' && (
          <div className="p-4 space-y-2">
            <AnimatePresence>
              {tasks.length === 0 && !addingTask && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-white/25 text-sm text-center italic py-8"
                >
                  No tasks yet. Add your daily routines below.
                </motion.div>
              )}
              {tasks.map(task => {
                const isChecked = todayLog.completedIds.includes(task.id);
                return (
                  <motion.div
                    layout
                    key={task.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className={twMerge(
                      "group flex items-center gap-3 p-3 rounded-xl border transition-all",
                      isChecked
                        ? "border-teal-500/30 bg-teal-500/10"
                        : "border-white/5 bg-white/[0.03] hover:bg-white/5"
                    )}
                  >
                    <button
                      onClick={() => toggleTask(task.id)}
                      className={twMerge(
                        "w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all shrink-0",
                        isChecked
                          ? "border-teal-400 bg-teal-400"
                          : "border-white/20 hover:border-teal-400/60"
                      )}
                    >
                      {isChecked && <Check className="w-3 h-3 text-black" />}
                    </button>

                    <span className={twMerge(
                      "flex-1 text-sm transition-colors",
                      isChecked ? "text-teal-300 line-through opacity-70" : "text-white/80"
                    )}>
                      {task.title}
                    </span>

                    <button
                      onClick={() => deleteTask(task.id)}
                      className="opacity-0 group-hover:opacity-100 p-1.5 text-white/20 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                      title="Remove task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {/* Add task input */}
            <AnimatePresence>
              {addingTask && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex items-center gap-2"
                >
                  <input
                    autoFocus
                    value={newTaskTitle}
                    onChange={e => setNewTaskTitle(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') addTask();
                      if (e.key === 'Escape') { setAddingTask(false); setNewTaskTitle(''); }
                    }}
                    placeholder="Task name..."
                    className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 outline-none focus:border-teal-500/50"
                  />
                  <button onClick={addTask} className="p-2 text-teal-400 hover:bg-teal-500/10 rounded-lg transition-colors">
                    <Check className="w-4 h-4" />
                  </button>
                  <button onClick={() => { setAddingTask(false); setNewTaskTitle(''); }} className="p-2 text-white/30 hover:bg-white/10 rounded-lg transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* WEEKLY REPORT VIEW */}
        {view === 'report' && (
          <div className="p-4 space-y-4">
            {/* Grade card */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex items-center gap-4">
              <div className={twMerge("text-4xl font-bold tabular-nums", grade.color)}>{grade.letter}</div>
              <div>
                <p className="text-white/80 font-medium">Weekly Score</p>
                <p className="text-white/40 text-sm">{weeklyPct}% completion</p>
                <p className="text-white/30 text-xs">{totalCompleted} / {totalSlots} tasks done</p>
              </div>
            </div>

            {/* Daily breakdown */}
            <div className="space-y-2">
              {weeklyData.map(({ dateKey, completed, missed, pct }) => {
                const isToday = dateKey === todayKey;
                const dayLabel = isToday ? 'Today' : new Date(dateKey + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
                const g = getGrade(pct);
                return (
                  <div key={dateKey} className={twMerge(
                    "rounded-lg border p-3",
                    isToday ? "border-teal-500/30 bg-teal-500/5" : "border-white/5 bg-white/[0.02]"
                  )}>
                    <div className="flex items-center justify-between mb-1">
                      <span className={twMerge("text-xs font-medium", isToday ? "text-teal-300" : "text-white/50")}>
                        {dayLabel}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-white/30 font-mono">{completed.length}/{tasks.length}</span>
                        <span className={twMerge("text-xs font-bold", g.color)}>{g.letter}</span>
                      </div>
                    </div>
                    <div className="h-1 bg-white/10 rounded-full overflow-hidden mb-2">
                      <div
                        className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {missed.length > 0 && (
                      <div className="mt-1.5 space-y-0.5">
                        {missed.map(t => (
                          <p key={t.id} className="text-[10px] text-red-400/60 flex items-center gap-1">
                            <X className="w-2.5 h-2.5" /> {t.title}
                          </p>
                        ))}
                      </div>
                    )}
                    {missed.length === 0 && tasks.length > 0 && (
                      <p className="text-[10px] text-emerald-400/60 flex items-center gap-1">
                        <Star className="w-2.5 h-2.5" fill="currentColor" /> All tasks completed!
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Add task button */}
      {view === 'checklist' && (
        <div className="p-3 border-t border-white/5 bg-white/[0.02] shrink-0">
          <button
            onClick={() => setAddingTask(true)}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-white/40 hover:text-teal-300 hover:bg-teal-500/10 transition-all text-xs border border-transparent hover:border-teal-500/20"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Routine Task
          </button>
        </div>
      )}
    </motion.div>
  );
};

export const DailyTasksPanel = React.memo(DailyTasksPanelComponent);
