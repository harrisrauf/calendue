import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, CheckSquare, Plus, Trash2, Check, X } from 'lucide-react';
import { TodoDayItem } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { twMerge } from 'tailwind-merge';

interface TodoDayPanelProps {
  isOpen: boolean;
  todos: TodoDayItem[];
  onUpdateTodos: (todos: TodoDayItem[]) => void;
  onClose: () => void;
  onClearCompleted: () => void;
}

const TodoDayPanelComponent: React.FC<TodoDayPanelProps> = ({
  isOpen,
  todos,
  onUpdateTodos,
  onClose,
  onClearCompleted,
}) => {
  const [newTodoTitle, setNewTodoTitle] = useState('');
  const [addingTodo, setAddingTodo] = useState(false);

  const toggleTodo = (id: string) => {
    onUpdateTodos(todos.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const addTodo = () => {
    if (!newTodoTitle.trim()) return;
    const newTodo: TodoDayItem = {
      id: uuidv4(),
      title: newTodoTitle.trim(),
      completed: false,
    };
    onUpdateTodos([...todos, newTodo]);
    setNewTodoTitle('');
    setAddingTodo(false);
  };

  const deleteTodo = (id: string) => {
    onUpdateTodos(todos.filter(t => t.id !== id));
  };

  const completedCount = todos.filter(t => t.completed).length;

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
          <CheckSquare className="w-4 h-4 text-indigo-400" />
          Todo-day
        </h3>
        <div className="flex items-center gap-2">
          {completedCount > 0 && (
            <button
              onClick={onClearCompleted}
              className="px-2 py-1 bg-white/5 hover:bg-white/10 rounded text-[10px] text-white/50 hover:text-white transition-colors uppercase tracking-wider"
            >
              Clear Done
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1 hover:bg-white/10 rounded text-white/50 hover:text-white transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-2">
          <AnimatePresence>
            {todos.length === 0 && !addingTodo && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-white/25 text-sm text-center italic py-8"
              >
                No tasks for today. Add what you need to do!
              </motion.div>
            )}
            {todos.map(todo => (
              <motion.div
                layout
                key={todo.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className={twMerge(
                  "group flex items-start gap-3 p-3 rounded-xl border transition-all",
                  todo.completed
                    ? "border-indigo-500/30 bg-indigo-500/10"
                    : "border-white/5 bg-white/[0.03] hover:bg-white/5"
                )}
              >
                <button
                  onClick={() => toggleTodo(todo.id)}
                  className={twMerge(
                    "mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all shrink-0",
                    todo.completed
                      ? "border-indigo-400 bg-indigo-400"
                      : "border-white/20 hover:border-indigo-400/60"
                  )}
                >
                  {todo.completed && <Check className="w-3 h-3 text-black" />}
                </button>

                <span className={twMerge(
                  "flex-1 text-sm transition-colors pt-0.5 leading-snug whitespace-normal break-words",
                  todo.completed ? "text-indigo-300 line-through opacity-70" : "text-white/80"
                )}>
                  {todo.title}
                </span>

                <button
                  onClick={() => deleteTodo(todo.id)}
                  className="opacity-0 group-hover:opacity-100 p-1.5 text-white/20 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all shrink-0"
                  title="Remove task"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>

          <AnimatePresence>
            {addingTodo && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-2 pt-1"
              >
                <input
                  autoFocus
                  value={newTodoTitle}
                  onChange={e => setNewTodoTitle(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') addTodo();
                    if (e.key === 'Escape') { setAddingTodo(false); setNewTodoTitle(''); }
                  }}
                  placeholder="Task name..."
                  className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 outline-none focus:border-indigo-500/50 min-w-0"
                />
                <button onClick={addTodo} className="p-2 text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors shrink-0">
                  <Check className="w-4 h-4" />
                </button>
                <button onClick={() => { setAddingTodo(false); setNewTodoTitle(''); }} className="p-2 text-white/30 hover:bg-white/10 rounded-lg transition-colors shrink-0">
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="p-3 border-t border-white/5 bg-white/[0.02] shrink-0">
        <button
          onClick={() => setAddingTodo(true)}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-white/40 hover:text-indigo-300 hover:bg-indigo-500/10 transition-all text-xs border border-transparent hover:border-indigo-500/20"
        >
          <Plus className="w-3.5 h-3.5" />
          Add To-Do
        </button>
      </div>
    </motion.div>
  );
};

export const TodoDayPanel = React.memo(TodoDayPanelComponent);
