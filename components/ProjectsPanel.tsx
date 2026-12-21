import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, Folder, Plus, Trash2, Check, X, ChevronDown } from 'lucide-react';
import { ProjectItem, ProjectChecklistItem } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { twMerge } from 'tailwind-merge';

interface ProjectsPanelProps {
  isOpen: boolean;
  projects: ProjectItem[];
  onUpdateProjects: (projects: ProjectItem[]) => void;
  onClose: () => void;
}

const ProjectsPanelComponent: React.FC<ProjectsPanelProps> = ({
  isOpen,
  projects,
  onUpdateProjects,
  onClose,
}) => {
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [addingProject, setAddingProject] = useState(false);
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);
  const [newChecklistItem, setNewChecklistItem] = useState<Record<string, string>>({});
  const [addingChecklistItem, setAddingChecklistItem] = useState<Record<string, boolean>>({});

  const addProject = () => {
    if (!newProjectTitle.trim()) return;
    const newProject: ProjectItem = {
      id: uuidv4(),
      title: newProjectTitle.trim(),
      checklist: [],
    };
    onUpdateProjects([...projects, newProject]);
    setNewProjectTitle('');
    setAddingProject(false);
  };

  const deleteProject = (projectId: string) => {
    onUpdateProjects(projects.filter(p => p.id !== projectId));
    if (expandedProjectId === projectId) setExpandedProjectId(null);
  };

  const toggleProjectExpand = (projectId: string) => {
    setExpandedProjectId(expandedProjectId === projectId ? null : projectId);
  };

  const addChecklistItem = (projectId: string) => {
    const title = newChecklistItem[projectId]?.trim();
    if (!title) return;
    
    const newItem: ProjectChecklistItem = {
      id: uuidv4(),
      title,
      completed: false,
    };
    
    onUpdateProjects(projects.map(p => 
      p.id === projectId 
        ? { ...p, checklist: [...p.checklist, newItem] }
        : p
    ));
    
    setNewChecklistItem({ ...newChecklistItem, [projectId]: '' });
    setAddingChecklistItem({ ...addingChecklistItem, [projectId]: false });
  };

  const toggleChecklistItem = (projectId: string, itemId: string) => {
    onUpdateProjects(projects.map(p => 
      p.id === projectId 
        ? { 
            ...p, 
            checklist: p.checklist.map(item => 
              item.id === itemId ? { ...item, completed: !item.completed } : item
            )
          }
        : p
    ));
  };

  const deleteChecklistItem = (projectId: string, itemId: string) => {
    onUpdateProjects(projects.map(p => 
      p.id === projectId 
        ? { ...p, checklist: p.checklist.filter(item => item.id !== itemId) }
        : p
    ));
  };

  const getProgress = (project: ProjectItem) => {
    const completed = project.checklist.filter(item => item.completed).length;
    const total = project.checklist.length;
    return { completed, total };
  };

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
          <Folder className="w-4 h-4 text-purple-400" />
          My Projects
        </h3>
        <button
          onClick={onClose}
          className="p-1 hover:bg-white/10 rounded text-white/50 hover:text-white transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-2">
          <AnimatePresence>
            {projects.length === 0 && !addingProject && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-white/25 text-sm text-center italic py-8"
              >
                No projects yet. Create your first project!
              </motion.div>
            )}
            {projects.map(project => {
              const progress = getProgress(project);
              const isExpanded = expandedProjectId === project.id;
              
              return (
                <motion.div
                  layout
                  key={project.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.2, ease: "easeInOut" }}
                  className="group border border-white/5 bg-white/[0.03] rounded-xl overflow-hidden"
                >
                  {/* Project Header */}
                  <div 
                    className="flex items-center gap-3 p-3 hover:bg-white/5 cursor-pointer transition-colors group-hover:bg-white/5"
                    onClick={() => toggleProjectExpand(project.id)}
                  >
                    <button className="shrink-0 text-white/40 hover:text-white transition-colors">
                      {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </button>
                    
                    <Folder className={twMerge(
                      "w-4 h-4 shrink-0",
                      isExpanded ? "text-purple-400" : "text-white/40"
                    )} />
                    
                    <span className="flex-1 text-sm text-white/80 font-medium">
                      {project.title}
                    </span>
                    
                    {project.checklist.length > 0 && (
                      <span className="text-xs text-white/40">
                        {progress.completed}/{progress.total}
                      </span>
                    )}
                    
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteProject(project.id); }}
                      className="opacity-0 group-hover:opacity-100 p-1.5 text-white/20 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all shrink-0"
                      title="Delete project"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Checklist Items */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: "easeInOut" }}
                        className="border-t border-white/5 bg-black/20"
                      >
                        <div className="p-3 space-y-1">
                          {project.checklist.length === 0 && !addingChecklistItem[project.id] && (
                            <div className="text-white/25 text-xs text-center italic py-2">
                              No tasks yet. Add your first task!
                            </div>
                          )}
                          {project.checklist.map(item => (
                            <div
                              key={item.id}
                              className="group flex items-start gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors"
                            >
                              <button
                                onClick={() => toggleChecklistItem(project.id, item.id)}
                                className={twMerge(
                                  "mt-0.5 w-4 h-4 rounded border-2 flex items-center justify-center transition-all shrink-0",
                                  item.completed
                                    ? "border-purple-400 bg-purple-400"
                                    : "border-white/20 hover:border-purple-400/60"
                                )}
                              >
                                {item.completed && <Check className="w-2.5 h-2.5 text-black" />}
                              </button>

                              <span className={twMerge(
                                "flex-1 text-xs transition-colors pt-0.5 leading-snug",
                                item.completed ? "text-purple-300 line-through opacity-70" : "text-white/70"
                              )}>
                                {item.title}
                              </span>

                              <button
                                onClick={() => deleteChecklistItem(project.id, item.id)}
                                className="opacity-0 group-hover:opacity-100 p-1 text-white/20 hover:text-red-400 hover:bg-red-500/10 rounded transition-all shrink-0"
                                title="Remove task"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ))}

                          {/* Add Checklist Item Input */}
                          <AnimatePresence>
                            {addingChecklistItem[project.id] && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.15, ease: "easeInOut" }}
                                className="flex items-center gap-2 pt-1"
                              >
                                <input
                                  autoFocus
                                  value={newChecklistItem[project.id] || ''}
                                  onChange={e => setNewChecklistItem({ ...newChecklistItem, [project.id]: e.target.value })}
                                  onKeyDown={e => {
                                    if (e.key === 'Enter') addChecklistItem(project.id);
                                    if (e.key === 'Escape') { 
                                      setAddingChecklistItem({ ...addingChecklistItem, [project.id]: false });
                                      setNewChecklistItem({ ...newChecklistItem, [project.id]: '' });
                                    }
                                  }}
                                  placeholder="Task name..."
                                  className="flex-1 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-white placeholder-white/20 outline-none focus:border-purple-500/50 min-w-0"
                                />
                                <button 
                                  onClick={() => addChecklistItem(project.id)} 
                                  className="p-1.5 text-purple-400 hover:bg-purple-500/10 rounded-lg transition-colors shrink-0"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button 
                                  onClick={() => { 
                                    setAddingChecklistItem({ ...addingChecklistItem, [project.id]: false });
                                    setNewChecklistItem({ ...newChecklistItem, [project.id]: '' });
                                  }} 
                                  className="p-1.5 text-white/30 hover:bg-white/10 rounded-lg transition-colors shrink-0"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <button
                            onClick={() => setAddingChecklistItem({ ...addingChecklistItem, [project.id]: true })}
                            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-white/30 hover:text-purple-300 hover:bg-purple-500/10 transition-all text-xs border border-transparent hover:border-purple-500/20 mt-1"
                          >
                            <Plus className="w-3 h-3" />
                            Add Task
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* Add Project Input */}
          <AnimatePresence>
            {addingProject && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.15, ease: "easeInOut" }}
                className="flex items-center gap-2 pt-1"
              >
                <input
                  autoFocus
                  value={newProjectTitle}
                  onChange={e => setNewProjectTitle(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') addProject();
                    if (e.key === 'Escape') { setAddingProject(false); setNewProjectTitle(''); }
                  }}
                  placeholder="Project name..."
                  className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-white/20 outline-none focus:border-purple-500/50 min-w-0"
                />
                <button onClick={addProject} className="p-2 text-purple-400 hover:bg-purple-500/10 rounded-lg transition-colors shrink-0">
                  <Check className="w-4 h-4" />
                </button>
                <button onClick={() => { setAddingProject(false); setNewProjectTitle(''); }} className="p-2 text-white/30 hover:bg-white/10 rounded-lg transition-colors shrink-0">
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="p-3 border-t border-white/5 bg-white/[0.02] shrink-0">
        <button
          onClick={() => setAddingProject(true)}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-white/40 hover:text-purple-300 hover:bg-purple-500/10 transition-all text-xs border border-transparent hover:border-purple-500/20"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Project
        </button>
      </div>
    </motion.div>
  );
};

export const ProjectsPanel = React.memo(ProjectsPanelComponent);
