import React, { useState } from 'react';
import {
  Plus,
  ExternalLink,
  Check,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Settings2,
  ImagePlus,
} from 'lucide-react';
import { useMihuos } from '../store/useMihuosStore';
import type { ProjectItem, ProjectTask, TaskStatus } from '../types';
import {
  SectionHeader,
  Modal,
  ConfirmDialog,
  StatusPill,
  Reveal,
} from '../components/ui/Primitives';
import {
  cn,
  createId,
  formatShortDate,
  readFileAsDataUrl,
  resolveAssetUrl,
  safeExternalUrl,
} from '../lib/utils';

const COLUMNS: TaskStatus[] = ['Backlog', 'In Progress', 'Review', 'Done'];

export const ProjectsPage: React.FC = () => {
  const { state, updateState, notify, triggerCelebration } = useMihuos();
  const [selectedId, setSelectedId] = useState<string>(state.projects[0]?.id ?? '');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [newMilestone, setNewMilestone] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProjectItem | null>(null);

  const [newProj, setNewProj] = useState({
    name: '',
    tagline: '',
    description: '',
    techStack: '',
    deadline: '2027-06-30',
    priority: 'medium' as 'high' | 'medium' | 'low',
    githubUrl: '',
  });

  const project = state.projects.find((p) => p.id === selectedId) ?? state.projects[0] ?? null;

  const getProjectProgress = (p: ProjectItem) => {
    if (p.useManualProgress && typeof p.manualProgress === 'number') return p.manualProgress;
    if (p.tasks.length === 0) return 0;
    return Math.round((p.tasks.filter((t) => t.status === 'Done').length / p.tasks.length) * 100);
  };

  const patchProject = (id: string, patch: Partial<ProjectItem>) => {
    updateState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const moveTask = (taskId: string, targetStatus: TaskStatus) => {
    if (!project) return;
    const prevTask = project.tasks.find((t) => t.id === taskId);
    if (!prevTask || prevTask.status === targetStatus) return;

    const updatedTasks = project.tasks.map((t) =>
      t.id === taskId ? { ...t, status: targetStatus } : t
    );
    patchProject(project.id, { tasks: updatedTasks });

    if (
      targetStatus === 'Done' &&
      updatedTasks.length > 0 &&
      updatedTasks.every((t) => t.status === 'Done')
    ) {
      triggerCelebration();
      notify(`All tasks done in ${project.name}!`, 'success');
    }
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !newTaskTitle.trim()) return;
    const task: ProjectTask = {
      id: createId('pt'),
      title: newTaskTitle.trim(),
      status: 'Backlog',
      priority: newTaskPriority,
    };
    patchProject(project.id, { tasks: [...project.tasks, task] });
    setNewTaskTitle('');
    notify('Task added to Backlog.', 'success');
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProj.name.trim()) return;
    const created: ProjectItem = {
      id: createId('proj'),
      name: newProj.name.trim(),
      tagline: newProj.tagline.trim() || 'Original Studio Project',
      description: newProj.description.trim(),
      techStack: newProj.techStack
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      priority: newProj.priority,
      deadline: newProj.deadline,
      status: 'Active',
      githubUrl: newProj.githubUrl.trim(),
      screenshots: ['/images/career.jpg'],
      notes: '',
      tasks: [],
      milestones: [],
    };
    updateState((prev) => ({ ...prev, projects: [...prev.projects, created] }));
    setSelectedId(created.id);
    setCreateOpen(false);
    setNewProj({
      name: '',
      tagline: '',
      description: '',
      techStack: '',
      deadline: '2027-06-30',
      priority: 'medium',
      githubUrl: '',
    });
    notify('Project created.', 'success');
  };

  const handleUploadScreenshot = async (file: File) => {
    if (!project) return;
    try {
      const url = await readFileAsDataUrl(file, 2);
      patchProject(project.id, { screenshots: [url, ...project.screenshots].slice(0, 4) });
      notify('Screenshot attached.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'warning');
    }
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Craft & Execution"
        title="Project Management Studio"
        subtitle="Build flagship systems and original creative worlds with focused Kanban boards, milestones, and crisp documentation."
        actions={
          <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
            <Plus className="w-3.5 h-3.5" />
            New Project
          </button>
        }
      />

      {/* Project Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {state.projects.map((p) => {
          const pct = getProjectProgress(p);
          const active = project?.id === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedId(p.id)}
              className={cn(
                'editorial-card p-5 text-left transition-all',
                active ? 'border-espresso ring-1 ring-espresso/20 bg-elevated' : 'editorial-card-hover'
              )}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <span className="text-[10px] uppercase tracking-[0.16em] text-subtle">
                  {p.status}
                </span>
                <StatusPill
                  tone={
                    p.priority === 'high'
                      ? 'terracotta'
                      : p.priority === 'medium'
                      ? 'brass'
                      : 'neutral'
                  }
                  className="py-0 px-1.5 text-[9px]"
                >
                  {p.priority}
                </StatusPill>
              </div>
              <h3 className="font-serif text-2xl font-medium text-charcoal leading-tight">
                {p.name}
              </h3>
              <p className="text-xs text-warm-grey mt-1 line-clamp-1">{p.tagline}</p>
              <div className="mt-4">
                <div className="flex justify-between text-[11px] font-mono text-subtle mb-1">
                  <span>{p.tasks.filter((t) => t.status === 'Done').length}/{p.tasks.length} tasks</span>
                  <span className="text-charcoal">{pct}%</span>
                </div>
                <div className="h-[3px] bg-cream rounded-full overflow-hidden">
                  <div className="h-full bg-olive transition-all duration-500" style={{ width: `${pct}%` }} />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Project Workspace */}
      {project && (
        <Reveal key={project.id} className="space-y-6">
          <div className="editorial-card p-6">
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
              <div className="max-w-3xl space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="eyebrow">{project.tagline}</p>
                  <StatusPill tone="olive">{project.status}</StatusPill>
                </div>
                <h2 className="font-serif text-3xl sm:text-4xl font-medium text-charcoal">
                  {project.name}
                </h2>
                <p className="text-sm text-warm-grey leading-relaxed">{project.description}</p>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {project.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.1em] bg-cream border border-hairline rounded-[2px] text-charcoal"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-start lg:items-end gap-2.5 shrink-0">
                <div className="flex items-center gap-2 text-xs font-mono text-warm-grey">
                  <Calendar className="w-3.5 h-3.5" />
                  Deadline: {formatShortDate(project.deadline)}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {safeExternalUrl(project.githubUrl) && (
                    <a
                      href={safeExternalUrl(project.githubUrl)!}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary py-2 px-3 text-[10px]"
                    >
                      GitHub <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditProjectOpen(true)}
                    className="btn-secondary py-2 px-3 text-[10px]"
                  >
                    <Settings2 className="w-3.5 h-3.5" />
                    Configure
                  </button>
                </div>
              </div>
            </div>

            {/* Add Task Bar */}
            <form
              onSubmit={handleAddTask}
              className="mt-6 pt-5 border-t divider-hairline flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder={`Add a task to ${project.name}...`}
                className="field-input flex-1 text-sm"
              />
              <select
                value={newTaskPriority}
                onChange={(e) => setNewTaskPriority(e.target.value as 'high' | 'medium' | 'low')}
                className="field-input sm:w-32 text-xs"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
              <button type="submit" className="btn-primary">
                <Plus className="w-3.5 h-3.5" />
                Add Task
              </button>
            </form>
          </div>

          {/* Kanban Board */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {COLUMNS.map((col, colIdx) => {
              const colTasks = project.tasks.filter((t) => t.status === col);
              return (
                <div
                  key={col}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedTaskId) {
                      moveTask(draggedTaskId, col);
                      setDraggedTaskId(null);
                    }
                  }}
                  className="bg-cream/55 border border-hairline rounded-[2px] p-3.5 min-h-[240px] flex flex-col"
                >
                  <div className="flex items-center justify-between pb-2.5 mb-3 border-b divider-hairline">
                    <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-charcoal">
                      {col}
                    </span>
                    <span className="text-[11px] font-mono text-subtle">{colTasks.length}</span>
                  </div>

                  <div className="space-y-2.5 flex-1">
                    {colTasks.length === 0 ? (
                      <p className="text-[11px] text-subtle italic text-center py-8 border border-dashed border-hairline rounded-[2px]">
                        Drop tasks here
                      </p>
                    ) : (
                      colTasks.map((task) => (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={() => setDraggedTaskId(task.id)}
                          onDragEnd={() => setDraggedTaskId(null)}
                          className={cn(
                            'p-3 bg-surface border border-hairline rounded-[2px] shadow-card cursor-grab active:cursor-grabbing space-y-2.5 transition-opacity',
                            draggedTaskId === task.id && 'opacity-50'
                          )}
                        >
                          <p className="text-sm text-charcoal leading-snug">{task.title}</p>
                          <div className="flex items-center justify-between gap-2">
                            <StatusPill
                              tone={
                                task.priority === 'high'
                                  ? 'terracotta'
                                  : task.priority === 'medium'
                                  ? 'brass'
                                  : 'neutral'
                              }
                              className="py-0 px-1.5 text-[9px]"
                            >
                              {task.priority}
                            </StatusPill>
                            <div className="flex items-center gap-0.5">
                              {colIdx > 0 && (
                                <button
                                  type="button"
                                  onClick={() => moveTask(task.id, COLUMNS[colIdx - 1])}
                                  title={`Move to ${COLUMNS[colIdx - 1]}`}
                                  className="p-1 text-subtle hover:text-charcoal hover:bg-cream rounded-[2px]"
                                  aria-label="Move task left"
                                >
                                  <ArrowLeft className="w-3 h-3" />
                                </button>
                              )}
                              {colIdx < COLUMNS.length - 1 && (
                                <button
                                  type="button"
                                  onClick={() => moveTask(task.id, COLUMNS[colIdx + 1])}
                                  title={`Move to ${COLUMNS[colIdx + 1]}`}
                                  className="p-1 text-subtle hover:text-charcoal hover:bg-cream rounded-[2px]"
                                  aria-label="Move task right"
                                >
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  patchProject(project.id, {
                                    tasks: project.tasks.filter((t) => t.id !== task.id),
                                  })
                                }
                                className="p-1 text-subtle hover:text-terracotta"
                                aria-label="Delete task"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Milestones, Notes & Screenshots */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 editorial-card p-6 space-y-4">
              <p className="eyebrow">Milestones</p>
              <div className="space-y-2">
                {project.milestones.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center gap-2.5 p-2.5 bg-elevated border border-hairline rounded-[2px]"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        patchProject(project.id, {
                          milestones: project.milestones.map((x) =>
                            x.id === m.id ? { ...x, completed: !x.completed } : x
                          ),
                        })
                      }
                      className={cn(
                        'w-4 h-4 rounded-[2px] border flex items-center justify-center shrink-0',
                        m.completed ? 'bg-olive border-olive text-white' : 'border-border-strong'
                      )}
                    >
                      {m.completed && <Check className="w-3 h-3" />}
                    </button>
                    <span className={cn('text-sm flex-1', m.completed && 'line-through text-warm-grey')}>
                      {m.title}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        patchProject(project.id, {
                          milestones: project.milestones.filter((x) => x.id !== m.id),
                        })
                      }
                      className="text-subtle hover:text-terracotta"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newMilestone.trim()) return;
                  patchProject(project.id, {
                    milestones: [
                      ...project.milestones,
                      { id: createId('pm'), title: newMilestone.trim(), completed: false },
                    ],
                  });
                  setNewMilestone('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={newMilestone}
                  onChange={(e) => setNewMilestone(e.target.value)}
                  placeholder="Add milestone..."
                  className="field-input text-xs flex-1"
                />
                <button type="submit" className="btn-secondary text-[10px]">
                  Add
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 editorial-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <p className="eyebrow">Notes & Visual References</p>
                <label className="btn-ghost cursor-pointer text-[11px] uppercase tracking-[0.12em]">
                  <ImagePlus className="w-3.5 h-3.5" />
                  Add Screenshot
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadScreenshot(f);
                    }}
                  />
                </label>
              </div>
              <textarea
                rows={4}
                value={project.notes}
                onChange={(e) => patchProject(project.id, { notes: e.target.value })}
                placeholder="Architecture decisions, sprint notes, render ideas..."
                className="field-input resize-none text-sm"
              />
              {project.screenshots.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {project.screenshots.map((img, i) => (
                    <div key={i} className="relative h-24 overflow-hidden rounded-[2px] border border-hairline group">
                      <img src={resolveAssetUrl(img)} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          patchProject(project.id, {
                            screenshots: project.screenshots.filter((_, idx) => idx !== i),
                          })
                        }
                        className="absolute top-1.5 right-1.5 p-1 bg-charcoal/70 text-white rounded-[2px] opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-label="Remove screenshot"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </Reveal>
      )}

      {/* Create Project Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        eyebrow="New Studio Build"
        title="Create Project"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <label className="field-label">Project Name</label>
            <input
              type="text"
              required
              value={newProj.name}
              onChange={(e) => setNewProj((p) => ({ ...p, name: e.target.value }))}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Tagline</label>
            <input
              type="text"
              value={newProj.tagline}
              onChange={(e) => setNewProj((p) => ({ ...p, tagline: e.target.value }))}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Description</label>
            <textarea
              rows={2}
              value={newProj.description}
              onChange={(e) => setNewProj((p) => ({ ...p, description: e.target.value }))}
              className="field-input resize-none"
            />
          </div>
          <div>
            <label className="field-label">Tech Stack (comma separated)</label>
            <input
              type="text"
              value={newProj.techStack}
              onChange={(e) => setNewProj((p) => ({ ...p, techStack: e.target.value }))}
              placeholder="Java, Spring Boot, PostgreSQL"
              className="field-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Deadline</label>
              <input
                type="date"
                value={newProj.deadline}
                onChange={(e) => setNewProj((p) => ({ ...p, deadline: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Priority</label>
              <select
                value={newProj.priority}
                onChange={(e) =>
                  setNewProj((p) => ({ ...p, priority: e.target.value as 'high' | 'medium' | 'low' }))
                }
                className="field-input"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
          <div>
            <label className="field-label">GitHub Repository URL</label>
            <input
              type="text"
              value={newProj.githubUrl}
              onChange={(e) => setNewProj((p) => ({ ...p, githubUrl: e.target.value }))}
              placeholder="https://github.com/..."
              className="field-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Project
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Project Settings Modal */}
      <Modal
        open={editProjectOpen && Boolean(project)}
        onClose={() => setEditProjectOpen(false)}
        eyebrow="Configure Project"
        title={project?.name ?? ''}
        maxWidthClass="max-w-lg"
      >
        {project && (
          <div className="space-y-4">
            <div>
              <label className="field-label">Name</label>
              <input
                type="text"
                value={project.name}
                onChange={(e) => patchProject(project.id, { name: e.target.value })}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Tagline</label>
              <input
                type="text"
                value={project.tagline}
                onChange={(e) => patchProject(project.id, { tagline: e.target.value })}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Description</label>
              <textarea
                rows={2}
                value={project.description}
                onChange={(e) => patchProject(project.id, { description: e.target.value })}
                className="field-input resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="field-label">Status</label>
                <select
                  value={project.status}
                  onChange={(e) =>
                    patchProject(project.id, {
                      status: e.target.value as ProjectItem['status'],
                    })
                  }
                  className="field-input"
                >
                  <option>Active</option>
                  <option>Planning</option>
                  <option>Paused</option>
                  <option>Completed</option>
                </select>
              </div>
              <div>
                <label className="field-label">Deadline</label>
                <input
                  type="date"
                  value={project.deadline}
                  onChange={(e) => patchProject(project.id, { deadline: e.target.value })}
                  className="field-input"
                />
              </div>
            </div>
            <div>
              <label className="field-label">Tech Stack (comma separated)</label>
              <input
                type="text"
                value={project.techStack.join(', ')}
                onChange={(e) =>
                  patchProject(project.id, {
                    techStack: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">GitHub Link</label>
              <input
                type="text"
                value={project.githubUrl || ''}
                onChange={(e) => patchProject(project.id, { githubUrl: e.target.value })}
                placeholder="https://github.com/..."
                className="field-input"
              />
            </div>
            <div className="flex items-center justify-between pt-3 border-t divider-hairline">
              <button
                type="button"
                onClick={() => {
                  setEditProjectOpen(false);
                  setDeleteTarget(project);
                }}
                className="btn-ghost text-terracotta"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Project
              </button>
              <button type="button" onClick={() => setEditProjectOpen(false)} className="btn-primary">
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project?"
        message={`Remove "${deleteTarget?.name}" and all its Kanban tasks?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          updateState((prev) => ({
            ...prev,
            projects: prev.projects.filter((p) => p.id !== deleteTarget.id),
          }));
          setSelectedId('');
          notify('Project deleted.', 'neutral');
        }}
      />
    </div>
  );
};
