import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Check,
  Flame,
  Bell,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useMihuos } from '../store/useMihuosStore';
import type { Habit, HabitCategory } from '../types';
import {
  SectionHeader,
  ProgressRing,
  Modal,
  ConfirmDialog,
  StatusPill,
  Reveal,
} from '../components/ui/Primitives';
import {
  addDaysISO,
  calculateBestHabitStreak,
  calculateHabitStreak,
  cn,
  createId,
  formatDayLabel,
  formatShortDate,
  getRecentDaysISO,
  getTodayISO,
} from '../lib/utils';
import { playChime } from '../lib/sound';

const HABIT_CATEGORIES: HabitCategory[] = [
  'Mindset',
  'Engineering',
  'Career',
  'Communication',
  'Health',
  'Creative',
  'Discipline',
];

export const HabitsPage: React.FC = () => {
  const { state, updateState, notify, triggerCelebration } = useMihuos();
  const todayISO = getTodayISO();
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [categoryFilter, setCategoryFilter] = useState<'All' | HabitCategory>('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Habit | null>(null);
  const [hoveredCell, setHoveredCell] = useState<{ iso: string; count: number; total: number } | null>(null);

  const [form, setForm] = useState({
    name: '',
    category: 'Mindset' as HabitCategory,
    targetFrequency: 'Daily',
    reminderTime: '',
    notes: '',
  });

  const habits = state.habits;
  const filteredHabits =
    categoryFilter === 'All'
      ? habits
      : habits.filter((h) => h.category === categoryFilter);

  const completedOnSelected = habits.filter((h) => h.completions[selectedDate]).length;
  const completionPct = habits.length
    ? Math.round((completedOnSelected / habits.length) * 100)
    : 0;

  const recent7 = useMemo(() => getRecentDaysISO(7, selectedDate), [selectedDate]);
  const heatmapDays = useMemo(() => getRecentDaysISO(84, todayISO), [todayISO]); // 12 weeks
  const last30 = useMemo(() => getRecentDaysISO(30, todayISO), [todayISO]);

  const weeklyChartData = useMemo(() => {
    return recent7.map((iso) => {
      const done = habits.filter((h) => h.completions[iso]).length;
      return {
        day: formatDayLabel(iso),
        iso,
        pct: habits.length ? Math.round((done / habits.length) * 100) : 0,
        done,
      };
    });
  }, [recent7, habits]);

  const weeklyConsistency = useMemo(() => {
    if (weeklyChartData.length === 0) return 0;
    return Math.round(
      weeklyChartData.reduce((s, d) => s + d.pct, 0) / weeklyChartData.length
    );
  }, [weeklyChartData]);

  const totalMissedLast30 = useMemo(() => {
    return habits.reduce((totalMissed, h) => {
      const activeDays = last30.filter((iso) => iso >= h.createdAt);
      const missed = activeDays.filter((iso) => iso < todayISO && !h.completions[iso]).length;
      return totalMissed + missed;
    }, 0);
  }, [habits, last30, todayISO]);

  const toggleCompletion = (habitId: string, dateISO: string) => {
    const target = habits.find((h) => h.id === habitId);
    const willBeDone = target ? !target.completions[dateISO] : false;
    const prevDoneCount = habits.filter((h) => h.completions[dateISO]).length;

    updateState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) =>
        h.id === habitId
          ? {
              ...h,
              completions: {
                ...h.completions,
                [dateISO]: !h.completions[dateISO],
              },
            }
          : h
      ),
    }));

    if (willBeDone) {
      if (prevDoneCount + 1 === habits.length && habits.length > 0 && dateISO === todayISO) {
        triggerCelebration();
        notify('100% daily routine completed. Remarkable consistency.', 'success');
      } else if (state.settings.notifications.focusSound) {
        playChime('habit');
      }
    }
  };

  const updateDailyNote = (habitId: string, dateISO: string, text: string) => {
    updateState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) =>
        h.id === habitId
          ? {
              ...h,
              dailyNotes: { ...h.dailyNotes, [dateISO]: text },
            }
          : h
      ),
    }));
  };

  const openCreateModal = () => {
    setEditingHabit(null);
    setForm({
      name: '',
      category: 'Mindset',
      targetFrequency: 'Daily',
      reminderTime: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (habit: Habit) => {
    setEditingHabit(habit);
    setForm({
      name: habit.name,
      category: habit.category,
      targetFrequency: habit.targetFrequency,
      reminderTime: habit.reminderTime || '',
      notes: habit.notes || '',
    });
    setModalOpen(true);
  };

  const handleSaveHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editingHabit) {
      updateState((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === editingHabit.id
            ? {
                ...h,
                name: form.name.trim(),
                category: form.category,
                targetFrequency: form.targetFrequency.trim() || 'Daily',
                reminderTime: form.reminderTime || undefined,
                notes: form.notes.trim(),
              }
            : h
        ),
      }));
      notify('Habit updated.', 'success');
    } else {
      const created: Habit = {
        id: createId('hab'),
        name: form.name.trim(),
        category: form.category,
        targetFrequency: form.targetFrequency.trim() || 'Daily',
        reminderTime: form.reminderTime || undefined,
        notes: form.notes.trim(),
        createdAt: todayISO,
        completions: {},
        dailyNotes: {},
      };
      updateState((prev) => ({ ...prev, habits: [...prev.habits, created] }));
      notify('Custom habit added.', 'success');
    }
    setModalOpen(false);
  };

  const getHeatColor = (ratio: number) => {
    if (ratio === 0) return 'var(--bg-surface-alt)';
    if (ratio < 0.34) return 'rgba(111, 110, 87, 0.28)';
    if (ratio < 0.67) return 'rgba(111, 110, 87, 0.56)';
    if (ratio < 1) return 'rgba(111, 110, 87, 0.80)';
    return 'var(--accent-espresso)';
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Daily Discipline"
        title="Routine & Habit Tracker"
        subtitle="Small rituals, repeated faithfully. Check off today or review past days, streaks, and missed patterns."
        actions={
          <>
            <div className="flex items-center border border-border-strong rounded-[2px] bg-surface">
              <button
                type="button"
                onClick={() => setSelectedDate(addDaysISO(selectedDate, -1))}
                aria-label="Previous day"
                className="p-2 hover:bg-cream text-warm-grey hover:text-charcoal"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(todayISO)}
                className="px-3 py-1.5 text-xs font-mono tabular-nums text-charcoal min-w-[110px] text-center"
              >
                {selectedDate === todayISO ? 'Today' : formatShortDate(selectedDate)}
              </button>
              <button
                type="button"
                onClick={() =>
                  setSelectedDate((d) => (d < todayISO ? addDaysISO(d, 1) : d))
                }
                disabled={selectedDate >= todayISO}
                aria-label="Next day"
                className="p-2 hover:bg-cream text-warm-grey hover:text-charcoal disabled:opacity-35"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <button type="button" onClick={openCreateModal} className="btn-primary">
              <Plus className="w-3.5 h-3.5" />
              New Habit
            </button>
          </>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Reveal className="lg:col-span-4">
          <div className="editorial-card p-6 flex items-center gap-6 h-full">
            <ProgressRing
              value={completionPct}
              size={112}
              strokeWidth={7}
              color={completionPct === 100 ? 'var(--accent-espresso)' : 'var(--accent-olive)'}
            >
              <span className="font-serif text-3xl font-medium text-charcoal tabular-nums">
                {completionPct}%
              </span>
            </ProgressRing>
            <div className="space-y-1.5">
              <p className="eyebrow">
                {selectedDate === todayISO ? 'Today' : formatShortDate(selectedDate)}
              </p>
              <p className="font-serif text-2xl font-medium text-charcoal tabular-nums">
                {completedOnSelected} / {habits.length}
              </p>
              <p className="text-xs text-warm-grey">
                Weekly consistency: <strong className="text-charcoal">{weeklyConsistency}%</strong>
              </p>
              <p className="text-xs text-subtle">
                Missed past 30d: <span className="tabular-nums">{totalMissedLast30}</span>
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.05} className="lg:col-span-8">
          <div className="editorial-card p-6 h-full">
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <p className="eyebrow mb-0.5">12-Week Consistency</p>
                <h2 className="font-serif text-2xl font-medium text-charcoal">Habit Heatmap</h2>
              </div>
              {hoveredCell ? (
                <span className="text-xs font-mono text-charcoal tabular-nums">
                  {formatShortDate(hoveredCell.iso)} · {hoveredCell.count}/{hoveredCell.total} done
                </span>
              ) : (
                <span className="text-[11px] text-subtle">Hover a day to inspect</span>
              )}
            </div>
            <div className="overflow-x-auto pb-1">
              <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-max">
                {heatmapDays.map((iso) => {
                  const count = habits.filter((h) => h.completions[iso]).length;
                  const ratio = habits.length > 0 ? count / habits.length : 0;
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setSelectedDate(iso)}
                      onMouseEnter={() =>
                        setHoveredCell({ iso, count, total: habits.length })
                      }
                      onMouseLeave={() => setHoveredCell(null)}
                      title={`${iso}: ${count}/${habits.length}`}
                      className={cn(
                        'w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[2px] transition-transform hover:scale-125',
                        iso === selectedDate && 'ring-1 ring-offset-1 ring-espresso'
                      )}
                      style={{ backgroundColor: getHeatColor(ratio) }}
                      aria-label={`${iso}: ${count} of ${habits.length} habits completed`}
                    />
                  );
                })}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] uppercase tracking-[0.12em] text-subtle">
              <span>Less</span>
              {[0, 0.25, 0.55, 0.85, 1].map((r) => (
                <span
                  key={r}
                  className="w-3 h-3 rounded-[2px]"
                  style={{ backgroundColor: getHeatColor(r) }}
                />
              ))}
              <span>All</span>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(['All', ...HABIT_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={cn(
              'px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] rounded-[2px] border transition-colors',
              categoryFilter === cat
                ? 'bg-espresso text-ivory border-espresso'
                : 'bg-transparent text-warm-grey border-hairline hover:border-border-strong'
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Habit Rows */}
      <div className="space-y-2.5">
        {filteredHabits.map((habit) => {
          const done = Boolean(habit.completions[selectedDate]);
          const streak = calculateHabitStreak(habit.completions, todayISO);
          const best = calculateBestHabitStreak(habit.completions);
          const expanded = expandedId === habit.id;
          const missed30 = last30.filter(
            (iso) => iso >= habit.createdAt && iso < todayISO && !habit.completions[iso]
          ).length;

          return (
            <div
              key={habit.id}
              className={cn(
                'editorial-card overflow-hidden transition-colors',
                done && 'bg-elevated/90'
              )}
            >
              <div className="px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3.5">
                <div className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0">
                  <motion.button
                    whileTap={{ scale: 0.88 }}
                    type="button"
                    onClick={() => toggleCompletion(habit.id, selectedDate)}
                    aria-label={`Mark ${habit.name} ${done ? 'incomplete' : 'complete'}`}
                    className={cn(
                      'w-6 h-6 rounded-[2px] border flex items-center justify-center shrink-0 transition-all',
                      done
                        ? 'bg-olive border-olive text-white'
                        : 'border-border-strong hover:border-espresso bg-surface'
                    )}
                  >
                    {done && <Check className="w-4 h-4" />}
                  </motion.button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={cn(
                          'text-[15px] font-medium truncate',
                          done ? 'line-through text-warm-grey' : 'text-charcoal'
                        )}
                      >
                        {habit.name}
                      </p>
                      <StatusPill tone="neutral" className="py-0 px-2 text-[9px]">
                        {habit.category}
                      </StatusPill>
                      {habit.reminderTime && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-subtle">
                          <Bell className="w-2.5 h-2.5" />
                          {habit.reminderTime}
                        </span>
                      )}
                    </div>
                    {habit.notes && (
                      <p className="text-xs text-subtle mt-0.5 truncate">{habit.notes}</p>
                    )}
                  </div>
                </div>

                {/* 7-day interactive mini matrix */}
                <div className="flex items-center gap-4 justify-between sm:justify-end">
                  <div className="hidden md:flex items-center gap-1">
                    {recent7.map((iso) => {
                      const dDone = Boolean(habit.completions[iso]);
                      return (
                        <button
                          key={iso}
                          type="button"
                          onClick={() => toggleCompletion(habit.id, iso)}
                          title={`${formatShortDate(iso)} (${formatDayLabel(iso)})`}
                          className={cn(
                            'w-6 h-6 rounded-[2px] text-[10px] font-mono border transition-colors',
                            dDone
                              ? 'bg-olive text-white border-olive'
                              : 'bg-cream/55 text-subtle border-hairline hover:border-border-strong'
                          )}
                        >
                          {formatDayLabel(iso)[0]}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-mono text-charcoal min-w-[54px]">
                    <Flame
                      className={cn(
                        'w-3.5 h-3.5',
                        streak > 0 ? 'text-brass' : 'text-subtle'
                      )}
                    />
                    <span className="tabular-nums">{streak}d</span>
                  </div>

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : habit.id)}
                      className="p-1.5 text-subtle hover:text-charcoal hover:bg-cream rounded-[2px]"
                      aria-label="Toggle habit notes & stats"
                    >
                      {expanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(habit)}
                      className="p-1.5 text-subtle hover:text-charcoal hover:bg-cream rounded-[2px]"
                      aria-label={`Edit ${habit.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(habit)}
                      className="p-1.5 text-subtle hover:text-terracotta hover:bg-terracotta/10 rounded-[2px]"
                      aria-label={`Delete ${habit.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <AnimatePresence>
                {expanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden border-t divider-hairline bg-cream/35"
                  >
                    <div className="px-5 py-4 space-y-3">
                      <div className="flex flex-wrap gap-6 text-xs text-warm-grey">
                        <span>
                          Frequency: <strong className="text-charcoal">{habit.targetFrequency}</strong>
                        </span>
                        <span>
                          Best Streak: <strong className="text-charcoal tabular-nums">{best} days</strong>
                        </span>
                        <span>
                          Missed (last 30d): <strong className="text-charcoal tabular-nums">{missed30}</strong>
                        </span>
                        <span>
                          Total Check-ins:{' '}
                          <strong className="text-charcoal tabular-nums">
                            {Object.values(habit.completions).filter(Boolean).length}
                          </strong>
                        </span>
                      </div>
                      <div>
                        <label className="field-label">
                          Note for {selectedDate === todayISO ? 'Today' : formatShortDate(selectedDate)}
                        </label>
                        <input
                          type="text"
                          value={habit.dailyNotes[selectedDate] || ''}
                          onChange={(e) => updateDailyNote(habit.id, selectedDate, e.target.value)}
                          placeholder="How did this go? Any friction or win..."
                          className="field-input text-sm"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      {/* Weekly Chart */}
      <Reveal delay={0.1}>
        <div className="editorial-card p-6">
          <p className="eyebrow mb-1">Rolling 7-Day Trend</p>
          <h3 className="font-serif text-2xl font-medium text-charcoal mb-5">
            Daily Completion Rate
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChartData} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="2 4" stroke="var(--border-hairline)" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  unit="%"
                  tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '2px',
                    fontSize: '12px',
                  }}
                  formatter={(v: number) => [`${v}%`, 'Completed']}
                />
                <Bar dataKey="pct" fill="var(--accent-espresso)" radius={[2, 2, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </Reveal>

      {/* Create / Edit Habit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        eyebrow="Routine Architecture"
        title={editingHabit ? 'Edit Habit' : 'Create Custom Habit'}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveHabit} className="space-y-4">
          <div>
            <label className="field-label">Habit Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. System Design reading"
              className="field-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as HabitCategory }))}
                className="field-input"
              >
                {HABIT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Reminder Time</label>
              <input
                type="time"
                value={form.reminderTime}
                onChange={(e) => setForm((f) => ({ ...f, reminderTime: e.target.value }))}
                className="field-input"
              />
            </div>
          </div>
          <div>
            <label className="field-label">Target Frequency</label>
            <input
              type="text"
              value={form.targetFrequency}
              onChange={(e) => setForm((f) => ({ ...f, targetFrequency: e.target.value }))}
              placeholder="Daily / 5x per week"
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Guidance Note</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Define what completion means..."
              className="field-input resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingHabit ? 'Save Changes' : 'Add Habit'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Habit?"
        message={`Remove "${deleteTarget?.name}" and its historical completion check-ins?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          updateState((prev) => ({
            ...prev,
            habits: prev.habits.filter((h) => h.id !== deleteTarget.id),
          }));
          notify('Habit removed.', 'neutral');
        }}
      />
    </div>
  );
};
