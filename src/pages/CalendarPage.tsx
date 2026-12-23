import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Bell,
} from 'lucide-react';
import { useMihuos } from '../store/useMihuosStore';
import type { CalendarEvent, CalendarEventCategory } from '../types';
import { SectionHeader, Modal, StatusPill } from '../components/ui/Primitives';
import {
  addDaysISO,
  cn,
  createId,
  formatDayLabel,
  formatFullDate,
  formatShortDate,
  getStartOfWeekISO,
  getTodayISO,
  parseISO,
  toISO,
} from '../lib/utils';

type CalView = 'month' | 'week' | 'day';

interface DisplayItem {
  id: string;
  title: string;
  date: string;
  time: string;
  kind: 'event' | 'milestone' | 'study' | 'workout' | 'followup';
  colorClass: string;
  editableEvent?: CalendarEvent;
}

const CATEGORIES: CalendarEventCategory[] = [
  'Focus',
  'Work',
  'Milestone',
  'Workout',
  'Personal',
  'Reminder',
  'Travel',
];

export const CalendarPage: React.FC = () => {
  const { state, updateState, notify } = useMihuos();
  const todayISO = getTodayISO();

  const [view, setView] = useState<CalView>('month');
  const [cursorISO, setCursorISO] = useState(todayISO);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [draggedEventId, setDraggedEventId] = useState<string | null>(null);
  const [showLayers, setShowLayers] = useState({
    event: true,
    milestone: true,
    study: true,
    workout: true,
    followup: true,
  });

  const [form, setForm] = useState({
    title: '',
    date: todayISO,
    startTime: '09:00',
    endTime: '10:00',
    category: 'Focus' as CalendarEventCategory,
    priority: 'medium' as 'high' | 'medium' | 'low',
    reminder: false,
    description: '',
  });

  // Aggregate calendar items from all modules
  const allItems = useMemo<DisplayItem[]>(() => {
    const list: DisplayItem[] = [];

    if (showLayers.event) {
      state.calendarEvents.forEach((ev) => {
        list.push({
          id: ev.id,
          title: ev.title,
          date: ev.date,
          time: ev.startTime,
          kind: 'event',
          colorClass: 'bg-espresso text-ivory border-espresso',
          editableEvent: ev,
        });
      });
    }

    if (showLayers.milestone) {
      state.projects.forEach((p) => {
        if (p.deadline) {
          list.push({
            id: `pdl_${p.id}`,
            title: `Deadline: ${p.name}`,
            date: p.deadline,
            time: 'All day',
            kind: 'milestone',
            colorClass: 'bg-brass/20 text-espresso border-brass/35',
          });
        }
        p.milestones.forEach((m) => {
          if (m.targetDate && !m.completed) {
            list.push({
              id: `pm_${m.id}`,
              title: m.title,
              date: m.targetDate,
              time: p.name,
              kind: 'milestone',
              colorClass: 'bg-brass/18 text-espresso border-brass/35',
            });
          }
        });
      });
    }

    if (showLayers.study) {
      state.studySessions.forEach((s) => {
        list.push({
          id: `st_${s.id}`,
          title: `${s.subject} (${s.durationMinutes}m)`,
          date: s.date,
          time: s.startTime,
          kind: 'study',
          colorClass: 'bg-[var(--accent-olive-soft)] text-olive border-olive/30',
        });
      });
    }

    if (showLayers.workout) {
      state.workouts.forEach((w) => {
        list.push({
          id: `wk_${w.id}`,
          title: w.title,
          date: w.date,
          time: w.isRestDay ? 'Rest' : `${w.durationMinutes}m`,
          kind: 'workout',
          colorClass: 'bg-cream text-charcoal border-border-strong',
        });
      });
    }

    if (showLayers.followup) {
      state.jobApplications.forEach((j) => {
        if (j.followUpDate) {
          list.push({
            id: `fu_${j.id}`,
            title: `Follow-up: ${j.company}`,
            date: j.followUpDate,
            time: j.status,
            kind: 'followup',
            colorClass: 'bg-terracotta/15 text-terracotta border-terracotta/30',
          });
        }
      });
    }

    return list;
  }, [
    showLayers,
    state.calendarEvents,
    state.projects,
    state.studySessions,
    state.workouts,
    state.jobApplications,
  ]);

  const monthGrid = useMemo(() => {
    const d = parseISO(cursorISO);
    const first = new Date(d.getFullYear(), d.getMonth(), 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday start
    const gridStart = new Date(first);
    gridStart.setDate(first.getDate() - startOffset);
    return Array.from({ length: 42 }).map((_, i) => {
      const cell = new Date(gridStart);
      cell.setDate(gridStart.getDate() + i);
      return {
        iso: toISO(cell),
        dayNum: cell.getDate(),
        inMonth: cell.getMonth() === d.getMonth(),
      };
    });
  }, [cursorISO]);

  const weekStart = getStartOfWeekISO(cursorISO);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }).map((_, i) => addDaysISO(weekStart, i)),
    [weekStart]
  );

  const navigate = (dir: -1 | 1) => {
    if (view === 'day') setCursorISO(addDaysISO(cursorISO, dir));
    else if (view === 'week') setCursorISO(addDaysISO(cursorISO, dir * 7));
    else {
      const d = parseISO(cursorISO);
      d.setMonth(d.getMonth() + dir);
      setCursorISO(toISO(d));
    }
  };

  const openCreate = (date = cursorISO) => {
    setEditing(null);
    setForm({
      title: '',
      date,
      startTime: '09:00',
      endTime: '10:00',
      category: 'Focus',
      priority: 'medium',
      reminder: false,
      description: '',
    });
    setModalOpen(true);
  };

  const openEdit = (ev: CalendarEvent) => {
    setEditing(ev);
    setForm({
      title: ev.title,
      date: ev.date,
      startTime: ev.startTime,
      endTime: ev.endTime,
      category: ev.category,
      priority: ev.priority,
      reminder: Boolean(ev.reminder),
      description: ev.description || '',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editing) {
      updateState((prev) => ({
        ...prev,
        calendarEvents: prev.calendarEvents.map((ev) =>
          ev.id === editing.id ? { ...ev, ...form, title: form.title.trim() } : ev
        ),
      }));
      notify('Event updated.', 'success');
    } else {
      updateState((prev) => ({
        ...prev,
        calendarEvents: [
          ...prev.calendarEvents,
          { id: createId('ev'), ...form, title: form.title.trim() },
        ],
      }));
      notify('Event scheduled.', 'success');
    }
    setModalOpen(false);
  };

  const rescheduleEvent = (eventId: string, newDate: string) => {
    updateState((prev) => ({
      ...prev,
      calendarEvents: prev.calendarEvents.map((ev) =>
        ev.id === eventId ? { ...ev, date: newDate } : ev
      ),
    }));
    notify(`Event rescheduled to ${formatShortDate(newDate)}.`, 'success');
  };

  const headerLabel = useMemo(() => {
    if (view === 'day') return formatFullDate(cursorISO);
    if (view === 'week') return `${formatShortDate(weekDays[0])} — ${formatShortDate(weekDays[6])}`;
    return parseISO(cursorISO).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  }, [view, cursorISO, weekDays]);

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Schedule & Horizons"
        title="Calendar & Planner"
        subtitle="Drag scheduled events to reschedule. Automatically brings together study blocks, workouts, project deadlines, and follow-ups."
        actions={
          <button type="button" onClick={() => openCreate()} className="btn-primary">
            <Plus className="w-3.5 h-3.5" />
            New Event
          </button>
        }
      />

      {/* Controls Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center border border-border-strong bg-surface rounded-[2px]">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Previous period"
              className="p-2 hover:bg-cream text-warm-grey hover:text-charcoal"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursorISO(todayISO)}
              className="px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-charcoal"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => navigate(1)}
              aria-label="Next period"
              className="p-2 hover:bg-cream text-warm-grey hover:text-charcoal"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <h2 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal">
            {headerLabel}
          </h2>
        </div>

        <div className="inline-flex border border-hairline bg-surface rounded-[2px] p-1 self-start">
          {(['day', 'week', 'month'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={cn(
                'px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] rounded-[2px]',
                view === v ? 'bg-espresso text-ivory' : 'text-warm-grey hover:text-charcoal'
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Layer toggles */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['event', 'Events'],
            ['milestone', 'Deadlines'],
            ['study', 'Study'],
            ['workout', 'Workouts'],
            ['followup', 'Follow-ups'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setShowLayers((l) => ({ ...l, [key]: !l[key] }))}
            className={cn(
              'px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] rounded-[2px] border transition-colors',
              showLayers[key]
                ? 'bg-cream border-border-strong text-charcoal'
                : 'border-hairline text-subtle opacity-60'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* MONTHLY VIEW */}
      {view === 'month' && (
        <div className="editorial-card overflow-hidden">
          <div className="grid grid-cols-7 border-b divider-hairline bg-elevated">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div
                key={d}
                className="py-2.5 px-2 text-center text-[10px] uppercase tracking-[0.18em] text-warm-grey font-medium"
              >
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthGrid.map((cell) => {
              const items = allItems.filter((i) => i.date === cell.iso);
              const isToday = cell.iso === todayISO;
              return (
                <div
                  key={cell.iso}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedEventId) {
                      rescheduleEvent(draggedEventId, cell.iso);
                      setDraggedEventId(null);
                    }
                  }}
                  onDoubleClick={() => openCreate(cell.iso)}
                  className={cn(
                    'min-h-[96px] sm:min-h-[112px] p-1.5 sm:p-2 border-r border-b divider-hairline flex flex-col gap-1 transition-colors',
                    !cell.inMonth && 'bg-cream/35 opacity-60',
                    isToday && 'bg-cream/65'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        'text-[11px] font-mono w-6 h-6 flex items-center justify-center rounded-full',
                        isToday ? 'bg-espresso text-ivory' : 'text-warm-grey'
                      )}
                    >
                      {cell.dayNum}
                    </span>
                    <button
                      type="button"
                      onClick={() => openCreate(cell.iso)}
                      className="text-subtle hover:text-charcoal opacity-0 hover:opacity-100 focus:opacity-100 text-xs px-1"
                      aria-label={`Add event on ${cell.iso}`}
                    >
                      +
                    </button>
                  </div>
                  <div className="space-y-1 overflow-hidden">
                    {items.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        draggable={Boolean(item.editableEvent)}
                        onDragStart={() => item.editableEvent && setDraggedEventId(item.editableEvent.id)}
                        onClick={() => item.editableEvent && openEdit(item.editableEvent)}
                        className={cn(
                          'px-1.5 py-0.5 text-[10px] rounded-[2px] border truncate',
                          item.colorClass,
                          item.editableEvent && 'cursor-pointer'
                        )}
                        title={`${item.time} · ${item.title}`}
                      >
                        {item.title}
                      </div>
                    ))}
                    {items.length > 3 && (
                      <button
                        type="button"
                        onClick={() => {
                          setCursorISO(cell.iso);
                          setView('day');
                        }}
                        className="text-[10px] text-subtle hover:text-charcoal px-1"
                      >
                        +{items.length - 3} more
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* WEEKLY VIEW */}
      {view === 'week' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDays.map((iso) => {
            const items = allItems.filter((i) => i.date === iso);
            const isToday = iso === todayISO;
            return (
              <div
                key={iso}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedEventId) {
                    rescheduleEvent(draggedEventId, iso);
                    setDraggedEventId(null);
                  }
                }}
                className={cn(
                  'editorial-card p-3.5 min-h-[260px] flex flex-col gap-2.5',
                  isToday && 'border-espresso bg-cream/40'
                )}
              >
                <div className="flex items-center justify-between pb-2 border-b divider-hairline">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.14em] text-subtle">
                      {formatDayLabel(iso)}
                    </p>
                    <p className="font-mono text-sm text-charcoal">{formatShortDate(iso)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreate(iso)}
                    className="p-1 text-subtle hover:text-charcoal"
                    aria-label={`Add event on ${iso}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="space-y-2 flex-1">
                  {items.length === 0 ? (
                    <p className="text-[11px] text-subtle italic py-4">Clear day</p>
                  ) : (
                    items.map((item) => (
                      <div
                        key={item.id}
                        draggable={Boolean(item.editableEvent)}
                        onDragStart={() => item.editableEvent && setDraggedEventId(item.editableEvent.id)}
                        onClick={() => item.editableEvent && openEdit(item.editableEvent)}
                        className={cn(
                          'p-2 rounded-[2px] border text-[11px]',
                          item.colorClass,
                          item.editableEvent && 'cursor-pointer'
                        )}
                      >
                        <p className="font-medium leading-snug">{item.title}</p>
                        <p className="text-[10px] opacity-80 font-mono mt-0.5">{item.time}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* DAILY VIEW */}
      {view === 'day' && (
        <div className="editorial-card p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between border-b divider-hairline pb-4">
            <h3 className="font-serif text-3xl font-medium text-charcoal">
              {formatFullDate(cursorISO)}
            </h3>
            <button type="button" onClick={() => openCreate(cursorISO)} className="btn-secondary">
              <Plus className="w-3.5 h-3.5" />
              Add Event
            </button>
          </div>
          {allItems.filter((i) => i.date === cursorISO).length === 0 ? (
            <p className="text-sm text-subtle italic py-10 text-center">
              Nothing scheduled for this day. Protect your quiet focus.
            </p>
          ) : (
            <div className="space-y-3">
              {allItems
                .filter((i) => i.date === cursorISO)
                .map((item) => (
                  <div
                    key={item.id}
                    className="p-4 border border-hairline bg-elevated rounded-[2px] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-warm-grey">{item.time}</span>
                        <StatusPill tone="neutral" className="py-0 px-1.5 text-[9px]">
                          {item.kind}
                        </StatusPill>
                        {item.editableEvent?.reminder && (
                          <Bell className="w-3 h-3 text-brass" />
                        )}
                      </div>
                      <p className="font-serif text-2xl font-medium text-charcoal mt-1">
                        {item.title}
                      </p>
                      {item.editableEvent?.description && (
                        <p className="text-xs text-warm-grey mt-1">
                          {item.editableEvent.description}
                        </p>
                      )}
                    </div>
                    {item.editableEvent && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(item.editableEvent!)}
                          className="btn-secondary py-1.5 px-3 text-[10px]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateState((prev) => ({
                              ...prev,
                              calendarEvents: prev.calendarEvents.filter(
                                (ev) => ev.id !== item.editableEvent!.id
                              ),
                            }));
                            notify('Event removed.', 'neutral');
                          }}
                          className="text-subtle hover:text-terracotta p-1.5"
                          aria-label="Delete event"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Event Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        eyebrow="Planner Entry"
        title={editing ? 'Edit Event' : 'Schedule Event'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="field-label">Event Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="field-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Date</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Category</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((f) => ({ ...f, category: e.target.value as CalendarEventCategory }))
                }
                className="field-input"
              >
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Start Time</label>
              <input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
                className="field-input font-mono"
              />
            </div>
            <div>
              <label className="field-label">End Time</label>
              <input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
                className="field-input font-mono"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-charcoal cursor-pointer">
            <input
              type="checkbox"
              checked={form.reminder}
              onChange={(e) => setForm((f) => ({ ...f, reminder: e.target.checked }))}
              className="accent-olive"
            />
            Mark with reminder flag
          </label>
          <div>
            <label className="field-label">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="field-input resize-none"
            />
          </div>
          <div className="flex items-center justify-between pt-3 border-t divider-hairline">
            {editing ? (
              <button
                type="button"
                onClick={() => {
                  updateState((prev) => ({
                    ...prev,
                    calendarEvents: prev.calendarEvents.filter((ev) => ev.id !== editing.id),
                  }));
                  setModalOpen(false);
                  notify('Event deleted.', 'neutral');
                }}
                className="btn-ghost text-terracotta"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                {editing ? 'Save Changes' : 'Add Event'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
