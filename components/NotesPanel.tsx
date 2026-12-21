import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, FileText, Plus, Star, Trash2, Edit3, Check, X } from 'lucide-react';
import { NoteFile } from '../types';
import { v4 as uuidv4 } from 'uuid';

interface NotesPanelProps {
  isOpen: boolean;
  notes: string; // scratchpad
  noteFiles: NoteFile[];
  onUpdate: (notes: string) => void;
  onUpdateNoteFiles: (files: NoteFile[]) => void;
  onClose: () => void;
}

const NotesPanelComponent: React.FC<NotesPanelProps> = ({
  isOpen,
  notes: initialNotes,
  noteFiles,
  onUpdate,
  onUpdateNoteFiles,
  onClose,
}) => {
  const [value, setValue] = useState(initialNotes);
  const [expandedNote, setExpandedNote] = useState<string | null>(null);
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  useEffect(() => { setValue(initialNotes); }, [initialNotes]);

  // Debounced scratchpad save
  useEffect(() => {
    const handler = setTimeout(() => {
      if (value !== initialNotes) onUpdate(value);
    }, 400);
    return () => clearTimeout(handler);
  }, [value, initialNotes, onUpdate]);

  const handleSaveAsNote = () => {
    if (!value.trim()) return;
    const now = new Date();
    const title = now.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const newNote: NoteFile = {
      id: uuidv4(),
      title,
      content: value.trim(),
      createdAt: now.toISOString(),
      starred: false,
    };
    onUpdateNoteFiles([newNote, ...noteFiles]);
    onUpdate(''); // clear scratchpad
    setValue('');
  };

  const handleToggleStar = (id: string) => {
    const updated = noteFiles.map(n => n.id === id ? { ...n, starred: !n.starred } : n);
    onUpdateNoteFiles(updated);
  };

  const handleDeleteNote = (id: string) => {
    onUpdateNoteFiles(noteFiles.filter(n => n.id !== id));
    if (expandedNote === id) setExpandedNote(null);
    if (editingNote === id) setEditingNote(null);
  };

  const startEdit = (note: NoteFile) => {
    setEditingNote(note.id);
    setEditTitle(note.title);
    setEditContent(note.content);
    setExpandedNote(note.id);
  };

  const saveEdit = () => {
    if (!editingNote) return;
    const updated = noteFiles.map(n =>
      n.id === editingNote ? { ...n, title: editTitle, content: editContent } : n
    );
    onUpdateNoteFiles(updated);
    setEditingNote(null);
  };

  // Sort: starred first, then by date desc
  const sortedNotes = [...noteFiles].sort((a, b) => {
    if (a.starred && !b.starred) return -1;
    if (!a.starred && b.starred) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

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
          <FileText className="w-4 h-4 text-emerald-400" />
          Notes
        </h3>
        <button
          onClick={onClose}
          className="p-1 hover:bg-white/10 rounded text-white/50 hover:text-white transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col min-h-0">
        {/* Scratchpad section */}
        <div className="flex flex-col border-b border-white/5 shrink-0" style={{ minHeight: '180px', maxHeight: '42%' }}>
          <div className="flex items-center justify-between px-4 pt-3 pb-1">
            <span className="text-[11px] text-white/30 uppercase tracking-wider font-medium">Scratchpad</span>
            <button
              onClick={handleSaveAsNote}
              title="Save scratchpad as a note"
              disabled={!value.trim()}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs hover:bg-emerald-500/20 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Plus className="w-3 h-3" />
              Save as Note
            </button>
          </div>
          <div className="flex-1 px-4 pb-2">
            <textarea
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Type anything here. Autosaved."
              className="w-full h-full min-h-[120px] bg-transparent text-white/80 placeholder-white/20 resize-none outline-none font-light leading-relaxed text-sm"
              spellCheck={false}
            />
          </div>
          <div className="px-4 pb-2 text-right">
            <span className="text-[10px] text-white/20">
              {value === initialNotes ? "Saved" : "Typing..."}
            </span>
          </div>
        </div>

        {/* Saved Notes section */}
        <div className="flex-1 overflow-y-auto">
          <div className="px-4 pt-3 pb-1 flex items-center justify-between sticky top-0 bg-black/40 backdrop-blur-md z-10">
            <span className="text-[11px] text-white/30 uppercase tracking-wider font-medium">
              Saved Notes {noteFiles.length > 0 && `(${noteFiles.length})`}
            </span>
          </div>

          {sortedNotes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-white/20 text-xs italic px-4 text-center">
              Save your scratchpad as a note using the button above.
            </div>
          ) : (
            <div className="px-3 pb-4 space-y-2">
              <AnimatePresence>
                {sortedNotes.map(note => (
                  <motion.div
                    key={note.id}
                    layout
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className={`rounded-xl border transition-all overflow-hidden ${note.starred ? 'border-amber-500/30 bg-amber-500/5' : 'border-white/5 bg-white/[0.03]'}`}
                  >
                    {/* Note header */}
                    <div className="flex items-start gap-2 p-3">
                      <button
                        onClick={() => handleToggleStar(note.id)}
                        className={`mt-0.5 shrink-0 transition-colors ${note.starred ? 'text-amber-400' : 'text-white/20 hover:text-amber-400/60'}`}
                        title={note.starred ? 'Unpin' : 'Pin to top'}
                      >
                        <Star className="w-3.5 h-3.5" fill={note.starred ? 'currentColor' : 'none'} />
                      </button>

                      <div
                        className="flex-1 min-w-0 cursor-pointer"
                        onClick={() => setExpandedNote(expandedNote === note.id ? null : note.id)}
                      >
                        {editingNote === note.id ? (
                          <input
                            value={editTitle}
                            onChange={e => setEditTitle(e.target.value)}
                            className="w-full bg-transparent text-white/90 text-sm font-medium outline-none border-b border-white/20 pb-0.5"
                            onClick={e => e.stopPropagation()}
                          />
                        ) : (
                          <p className="text-white/90 text-sm font-medium truncate">{note.title}</p>
                        )}
                        <p className="text-white/30 text-[10px] mt-0.5">
                          {new Date(note.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {editingNote === note.id ? (
                          <>
                            <button onClick={saveEdit} className="p-1.5 text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors" title="Save">
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => setEditingNote(null)} className="p-1.5 text-white/30 hover:bg-white/10 rounded-lg transition-colors" title="Cancel">
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button onClick={() => startEdit(note)} className="p-1.5 text-white/20 hover:text-white/60 hover:bg-white/5 rounded-lg transition-colors" title="Edit">
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => handleDeleteNote(note.id)} className="p-1.5 text-white/20 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors" title="Delete">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Expanded content */}
                    <AnimatePresence>
                      {(expandedNote === note.id) && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden border-t border-white/5"
                        >
                          <div className="px-3 py-3">
                            {editingNote === note.id ? (
                              <textarea
                                value={editContent}
                                onChange={e => setEditContent(e.target.value)}
                                rows={6}
                                className="w-full bg-white/5 text-white/80 text-sm rounded-lg p-2 outline-none resize-none leading-relaxed border border-white/10 focus:border-white/20"
                              />
                            ) : (
                              <p className="text-white/60 text-sm leading-relaxed whitespace-pre-wrap">{note.content}</p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export const NotesPanel = React.memo(NotesPanelComponent);