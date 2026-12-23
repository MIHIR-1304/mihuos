import React, { useMemo, useState } from 'react';
import {
  Plus,
  Dumbbell,
  Flame,
  Trophy,
  Trash2,
  Check,
  ImagePlus,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useMihuos } from '../store/useMihuosStore';
import type { WorkoutLog, WorkoutSetLog } from '../types';
import {
  SectionHeader,
  Modal,
  EmptyState,
  StatusPill,
  Reveal,
} from '../components/ui/Primitives';
import {
  addDaysISO,
  cn,
  createId,
  formatDayLabel,
  formatShortDate,
  getStartOfWeekISO,
  getTodayISO,
  readFileAsDataUrl,
  resolveAssetUrl,
} from '../lib/utils';

export const FitnessPage: React.FC = () => {
  const { state, updateState, notify } = useMihuos();
  const todayISO = getTodayISO();

  const [tab, setTab] = useState<'workouts' | 'measurements' | 'exercises' | 'photos'>('workouts');
  const [workoutModalOpen, setWorkoutModalOpen] = useState(false);
  const [measureModalOpen, setMeasureModalOpen] = useState(false);
  const [prModalOpen, setPrModalOpen] = useState(false);
  const [exModalOpen, setExModalOpen] = useState(false);
  const [newMilestone, setNewMilestone] = useState('');

  const [workoutForm, setWorkoutForm] = useState({
    date: todayISO,
    title: 'Upper Body Strength',
    isRestDay: false,
    durationMinutes: 60,
    notes: '',
    exercises: [] as WorkoutSetLog[],
  });
  const [draftSet, setDraftSet] = useState({
    exerciseName: state.exerciseDatabase[0]?.name || '',
    sets: 3,
    reps: '8-10',
    weightKg: 0,
  });

  const [measureForm, setMeasureForm] = useState({
    date: todayISO,
    weightKg: '',
    chestCm: '',
    waistCm: '',
    armsCm: '',
    shouldersCm: '',
    thighsCm: '',
    bodyFatPct: '',
    notes: '',
  });

  const [prForm, setPrForm] = useState({ exercise: '', record: '', date: todayISO, notes: '' });
  const [exForm, setExForm] = useState({ name: '', muscleGroup: '', equipment: '', notes: '' });

  // Workout streak
  const workoutStreak = useMemo(() => {
    const activeDates = new Set(state.workouts.map((w) => w.date));
    let streak = 0;
    let cursor = activeDates.has(todayISO) ? todayISO : addDaysISO(todayISO, -1);
    while (activeDates.has(cursor)) {
      streak++;
      cursor = addDaysISO(cursor, -1);
      if (streak > 3650) break;
    }
    return streak;
  }, [state.workouts, todayISO]);

  const weekStart = getStartOfWeekISO(todayISO);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }).map((_, i) => addDaysISO(weekStart, i)),
    [weekStart]
  );

  const weightChartData = useMemo(() => {
    return state.measurements
      .filter((m) => typeof m.weightKg === 'number' && m.weightKg > 0)
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((m) => ({
        date: formatShortDate(m.date),
        weight: m.weightKg,
      }));
  }, [state.measurements]);

  const latestMeasurement = useMemo(() => {
    if (state.measurements.length === 0) return null;
    return state.measurements.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
  }, [state.measurements]);

  const workoutsThisWeek = state.workouts.filter(
    (w) => !w.isRestDay && weekDays.includes(w.date)
  ).length;

  const addDraftExercise = () => {
    if (!draftSet.exerciseName.trim()) return;
    setWorkoutForm((f) => ({
      ...f,
      exercises: [
        ...f.exercises,
        {
          id: createId('ws'),
          exerciseName: draftSet.exerciseName.trim(),
          sets: Math.max(1, Number(draftSet.sets) || 1),
          reps: draftSet.reps.trim() || '10',
          weightKg: Math.max(0, Number(draftSet.weightKg) || 0),
        },
      ],
    }));
  };

  const handleSaveWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    const entry: WorkoutLog = {
      id: createId('wk'),
      date: workoutForm.date,
      title: workoutForm.isRestDay ? 'Rest & Recovery' : workoutForm.title.trim() || 'Training Session',
      isRestDay: workoutForm.isRestDay,
      durationMinutes: workoutForm.isRestDay ? 0 : Math.max(0, Number(workoutForm.durationMinutes) || 0),
      notes: workoutForm.notes.trim(),
      exercises: workoutForm.isRestDay ? [] : workoutForm.exercises,
    };
    updateState((prev) => ({
      ...prev,
      workouts: [entry, ...prev.workouts],
    }));
    setWorkoutModalOpen(false);
    setWorkoutForm({
      date: todayISO,
      title: 'Upper Body Strength',
      isRestDay: false,
      durationMinutes: 60,
      notes: '',
      exercises: [],
    });
    notify(entry.isRestDay ? 'Rest day logged.' : 'Workout logged.', 'success');
  };

  const handleSaveMeasurement = (e: React.FormEvent) => {
    e.preventDefault();
    const numOrUndef = (v: string) => (v.trim() === '' ? undefined : Number(v));
    updateState((prev) => ({
      ...prev,
      measurements: [
        {
          id: createId('ms'),
          date: measureForm.date,
          weightKg: numOrUndef(measureForm.weightKg),
          chestCm: numOrUndef(measureForm.chestCm),
          waistCm: numOrUndef(measureForm.waistCm),
          armsCm: numOrUndef(measureForm.armsCm),
          shouldersCm: numOrUndef(measureForm.shouldersCm),
          thighsCm: numOrUndef(measureForm.thighsCm),
          bodyFatPct: numOrUndef(measureForm.bodyFatPct),
          notes: measureForm.notes.trim(),
        },
        ...prev.measurements,
      ],
    }));
    setMeasureModalOpen(false);
    setMeasureForm({
      date: todayISO,
      weightKg: '',
      chestCm: '',
      waistCm: '',
      armsCm: '',
      shouldersCm: '',
      thighsCm: '',
      bodyFatPct: '',
      notes: '',
    });
    notify('Measurements recorded.', 'success');
  };

  const handlePhotoUpload = async (file: File) => {
    try {
      const dataUrl = await readFileAsDataUrl(file, 2);
      updateState((prev) => ({
        ...prev,
        progressPhotos: [
          {
            id: createId('ph'),
            date: todayISO,
            label: `Check-in ${formatShortDate(todayISO)}`,
            dataUrl,
          },
          ...prev.progressPhotos,
        ],
      }));
      notify('Progress photo saved locally in this browser.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'warning');
    }
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Physical Discipline"
        title="Fitness & Transformation"
        subtitle="Building an athletic, functional physique inspired by Toji Fushiguro. Only real logged measurements and lifts appear here."
        actions={
          <button
            type="button"
            onClick={() => setWorkoutModalOpen(true)}
            className="btn-primary"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Workout
          </button>
        }
      />

      {/* Editorial Banner */}
      <Reveal>
        <div className="relative h-48 sm:h-56 overflow-hidden rounded-[2px] border border-hairline bg-charcoal flex items-end">
          <img
            src={resolveAssetUrl('/images/personal.jpg')}
            alt="Minimalist luxury training sanctuary"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-80"
          />
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(95deg, rgba(27,25,23,0.82) 0%, rgba(27,25,23,0.38) 100%)',
            }}
          />
          <div className="relative z-10 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between w-full gap-4 text-[#FDFBF7]">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#E6DCCB]/85 mb-1">
                Physique Standard
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium">
                Calm strength, lean symmetry, relentless consistency.
              </h2>
            </div>
            <div className="flex items-center gap-6 shrink-0">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6DCCB]/75">Streak</p>
                <p className="font-serif text-3xl tabular-nums flex items-center gap-1.5">
                  <Flame className="w-5 h-5 text-[#D5C1A0]" />
                  {workoutStreak}d
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#E6DCCB]/75">This Week</p>
                <p className="font-serif text-3xl tabular-nums">
                  {workoutsThisWeek}/{state.settings.profile.weeklyWorkoutGoal}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Reveal>

      {/* Weekly Calendar Strip */}
      <div className="editorial-card p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="eyebrow">This Week’s Rhythm</p>
          <span className="text-[11px] font-mono text-subtle">
            {formatShortDate(weekDays[0])} — {formatShortDate(weekDays[6])}
          </span>
        </div>
        <div className="grid grid-cols-7 gap-2">
          {weekDays.map((iso) => {
            const log = state.workouts.find((w) => w.date === iso);
            const isToday = iso === todayISO;
            return (
              <div
                key={iso}
                className={cn(
                  'p-2.5 sm:p-3 rounded-[2px] border text-center transition-colors',
                  log && !log.isRestDay
                    ? 'bg-[var(--accent-olive-soft)] border-olive/35'
                    : log?.isRestDay
                    ? 'bg-cream border-hairline'
                    : isToday
                    ? 'border-espresso bg-elevated'
                    : 'bg-elevated/50 border-hairline'
                )}
              >
                <p className="text-[10px] uppercase tracking-[0.14em] text-subtle">
                  {formatDayLabel(iso)}
                </p>
                <p className="font-mono text-xs text-charcoal mt-0.5">{iso.slice(-2)}</p>
                <p className="text-[10px] mt-1.5 font-medium truncate text-charcoal">
                  {log ? (log.isRestDay ? 'Rest' : 'Trained') : '—'}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b divider-hairline pb-4">
        {(
          [
            { id: 'workouts', label: 'Workouts & PRs' },
            { id: 'measurements', label: 'Body Measurements' },
            { id: 'exercises', label: 'Exercise Database' },
            { id: 'photos', label: 'Progress Photos' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              'px-4 py-2 text-xs uppercase tracking-[0.14em] rounded-[2px] border transition-colors',
              tab === t.id
                ? 'bg-espresso text-ivory border-espresso'
                : 'border-hairline text-warm-grey hover:border-border-strong'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Workouts & PRs */}
      {tab === 'workouts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 editorial-card p-6">
            <div className="flex items-baseline justify-between mb-4">
              <div>
                <p className="eyebrow mb-1">Training Log</p>
                <h3 className="font-serif text-2xl font-medium text-charcoal">Workout History</h3>
              </div>
              <span className="text-xs font-mono text-subtle">{state.workouts.length} logged</span>
            </div>
            {state.workouts.length === 0 ? (
              <EmptyState
                icon={<Dumbbell className="w-5 h-5" />}
                title="No workouts logged yet"
                description="Log your first strength session or rest day with exercises, sets, reps, and weights."
                action={
                  <button type="button" onClick={() => setWorkoutModalOpen(true)} className="btn-secondary">
                    Log First Session
                  </button>
                }
              />
            ) : (
              <div className="space-y-3 max-h-[460px] overflow-y-auto">
                {state.workouts.map((w) => (
                  <div key={w.id} className="p-4 border border-hairline bg-elevated rounded-[2px]">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-serif text-2xl font-medium text-charcoal">{w.title}</h4>
                          <StatusPill tone={w.isRestDay ? 'neutral' : 'olive'}>
                            {w.isRestDay ? 'Rest Day' : `${w.durationMinutes} min`}
                          </StatusPill>
                        </div>
                        <p className="text-[11px] font-mono text-subtle mt-0.5">
                          {formatShortDate(w.date)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            workouts: prev.workouts.filter((x) => x.id !== w.id),
                          }))
                        }
                        className="text-subtle hover:text-terracotta p-1"
                        aria-label="Delete workout"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {w.exercises.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t divider-hairline space-y-1 text-xs">
                        {w.exercises.map((ex) => (
                          <div key={ex.id} className="flex justify-between">
                            <span className="text-charcoal">{ex.exerciseName}</span>
                            <span className="font-mono text-warm-grey tabular-nums">
                              {ex.sets} × {ex.reps} {ex.weightKg > 0 ? `@ ${ex.weightKg}kg` : '(BW)'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    {w.notes && <p className="text-xs text-warm-grey mt-2 italic">{w.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            {/* Personal Records */}
            <div className="editorial-card p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="eyebrow mb-1">Benchmarks</p>
                  <h3 className="font-serif text-2xl font-medium text-charcoal">Personal Records</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPrModalOpen(true)}
                  className="btn-secondary py-1.5 px-3 text-[10px]"
                >
                  <Plus className="w-3 h-3" /> Add PR
                </button>
              </div>
              {state.fitnessPRs.length === 0 ? (
                <p className="text-sm text-subtle italic py-4">
                  No personal records logged yet. Record your real starting benchmarks.
                </p>
              ) : (
                <div className="divide-y divider-hairline">
                  {state.fitnessPRs.map((pr) => (
                    <div key={pr.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Trophy className="w-3.5 h-3.5 text-brass shrink-0" />
                        <div>
                          <p className="text-sm text-charcoal font-medium">{pr.exercise}</p>
                          <p className="text-[10px] font-mono text-subtle">{formatShortDate(pr.date)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm text-espresso font-medium">
                          {pr.record}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateState((prev) => ({
                              ...prev,
                              fitnessPRs: prev.fitnessPRs.filter((x) => x.id !== pr.id),
                            }))
                          }
                          className="text-subtle hover:text-terracotta"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Fitness Milestones */}
            <div className="editorial-card p-6 space-y-3">
              <p className="eyebrow">Fitness Milestones</p>
              <div className="space-y-2">
                {state.fitnessMilestones.map((m) => (
                  <div key={m.id} className="flex items-center gap-2.5 text-sm">
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          fitnessMilestones: prev.fitnessMilestones.map((x) =>
                            x.id === m.id ? { ...x, completed: !x.completed } : x
                          ),
                        }))
                      }
                      className={cn(
                        'w-4 h-4 rounded-[2px] border flex items-center justify-center shrink-0',
                        m.completed ? 'bg-olive border-olive text-white' : 'border-border-strong'
                      )}
                    >
                      {m.completed && <Check className="w-3 h-3" />}
                    </button>
                    <span className={cn('flex-1', m.completed && 'line-through text-warm-grey')}>
                      {m.title}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          fitnessMilestones: prev.fitnessMilestones.filter((x) => x.id !== m.id),
                        }))
                      }
                      className="text-subtle hover:text-terracotta"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newMilestone.trim()) return;
                  updateState((prev) => ({
                    ...prev,
                    fitnessMilestones: [
                      ...prev.fitnessMilestones,
                      { id: createId('fm'), title: newMilestone.trim(), completed: false },
                    ],
                  }));
                  setNewMilestone('');
                }}
                className="flex gap-2 pt-2"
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
          </div>
        </div>
      )}

      {/* Measurements */}
      {tab === 'measurements' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-warm-grey">
              All values are entered exclusively by you — zero fabricated health baselines.
            </p>
            <button type="button" onClick={() => setMeasureModalOpen(true)} className="btn-primary">
              <Plus className="w-3.5 h-3.5" />
              Log Measurements
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Weight', val: latestMeasurement?.weightKg, unit: 'kg' },
              { label: 'Shoulders', val: latestMeasurement?.shouldersCm, unit: 'cm' },
              { label: 'Chest', val: latestMeasurement?.chestCm, unit: 'cm' },
              { label: 'Waist', val: latestMeasurement?.waistCm, unit: 'cm' },
              { label: 'Arms', val: latestMeasurement?.armsCm, unit: 'cm' },
              { label: 'Body Fat', val: latestMeasurement?.bodyFatPct, unit: '%' },
            ].map((m) => (
              <div key={m.label} className="editorial-card p-4">
                <p className="eyebrow text-[10px] mb-1.5">{m.label}</p>
                <p className="font-serif text-3xl text-charcoal tabular-nums">
                  {typeof m.val === 'number' ? `${m.val}${m.unit}` : '—'}
                </p>
              </div>
            ))}
          </div>

          <div className="editorial-card p-6">
            <p className="eyebrow mb-1">Trend</p>
            <h3 className="font-serif text-2xl font-medium text-charcoal mb-4">Weight Progress</h3>
            {weightChartData.length < 2 ? (
              <EmptyState
                icon={<Activity className="w-5 h-5" />}
                title="Need at least 2 entries for a trendline"
                description="Log your real body weight over time to visualize your trajectory."
                action={
                  <button type="button" onClick={() => setMeasureModalOpen(true)} className="btn-secondary">
                    Log Baseline
                  </button>
                }
                className="py-8"
              />
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightChartData} margin={{ left: -12, right: 16 }}>
                    <CartesianGrid strokeDasharray="2 4" stroke="var(--border-hairline)" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                    <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} unit="kg" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-strong)',
                        borderRadius: '2px',
                        fontSize: '12px',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      stroke="var(--accent-espresso)"
                      strokeWidth={2}
                      dot={{ r: 4, fill: 'var(--accent-espresso)' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Exercise Database */}
      {tab === 'exercises' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button type="button" onClick={() => setExModalOpen(true)} className="btn-primary">
              <Plus className="w-3.5 h-3.5" />
              Add Exercise
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {state.exerciseDatabase.map((ex) => (
              <div key={ex.id} className="editorial-card p-5 flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-olive">
                    {ex.muscleGroup}
                  </p>
                  <h4 className="font-serif text-2xl font-medium text-charcoal mt-0.5">
                    {ex.name}
                  </h4>
                  <p className="text-xs text-subtle mt-1">{ex.equipment}</p>
                  {ex.notes && <p className="text-xs text-warm-grey mt-2">{ex.notes}</p>}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      exerciseDatabase: prev.exerciseDatabase.filter((x) => x.id !== ex.id),
                    }))
                  }
                  className="text-subtle hover:text-terracotta p-1"
                  aria-label="Delete exercise"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Progress Photos */}
      {tab === 'photos' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-warm-grey">
              Photos are stored privately inside this browser’s local storage only.
            </p>
            <label className="btn-primary cursor-pointer">
              <ImagePlus className="w-3.5 h-3.5" />
              Upload Check-in Photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handlePhotoUpload(f);
                }}
              />
            </label>
          </div>
          {state.progressPhotos.length === 0 ? (
            <EmptyState
              icon={<ImagePlus className="w-5 h-5" />}
              title="No progress photos yet"
              description="Upload private physique check-ins over time to compare calm, honest visual progression."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {state.progressPhotos.map((ph) => (
                <div key={ph.id} className="editorial-card overflow-hidden group">
                  <div className="relative h-72 bg-cream">
                    <img src={ph.dataUrl} alt={ph.label} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          progressPhotos: prev.progressPhotos.filter((x) => x.id !== ph.id),
                        }))
                      }
                      className="absolute top-2.5 right-2.5 p-1.5 bg-charcoal/70 text-white rounded-[2px] opacity-0 group-hover:opacity-100 transition-opacity"
                      aria-label="Delete photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-3.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-charcoal">{ph.label}</span>
                    <span className="font-mono text-subtle">{formatShortDate(ph.date)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Log Workout Modal */}
      <Modal
        open={workoutModalOpen}
        onClose={() => setWorkoutModalOpen(false)}
        eyebrow="Training Session"
        title="Log Workout"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveWorkout} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Date</label>
              <input
                type="date"
                required
                value={workoutForm.date}
                onChange={(e) => setWorkoutForm((f) => ({ ...f, date: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Duration (min)</label>
              <input
                type="number"
                disabled={workoutForm.isRestDay}
                min={0}
                value={workoutForm.durationMinutes}
                onChange={(e) =>
                  setWorkoutForm((f) => ({ ...f, durationMinutes: Number(e.target.value) }))
                }
                className="field-input font-mono"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-charcoal cursor-pointer">
            <input
              type="checkbox"
              checked={workoutForm.isRestDay}
              onChange={(e) => setWorkoutForm((f) => ({ ...f, isRestDay: e.target.checked }))}
              className="accent-olive"
            />
            Mark as Rest & Recovery Day
          </label>

          {!workoutForm.isRestDay && (
            <>
              <div>
                <label className="field-label">Session Title</label>
                <input
                  type="text"
                  value={workoutForm.title}
                  onChange={(e) => setWorkoutForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Push / Pull / Legs / Full Body"
                  className="field-input"
                />
              </div>

              <div className="p-4 bg-cream/40 border border-hairline rounded-[2px] space-y-3">
                <p className="field-label mb-0">Add Exercise Sets</p>
                <div className="grid grid-cols-12 gap-2">
                  <input
                    list="exercise-list"
                    value={draftSet.exerciseName}
                    onChange={(e) => setDraftSet((d) => ({ ...d, exerciseName: e.target.value }))}
                    placeholder="Exercise"
                    className="field-input col-span-12 sm:col-span-5 text-xs"
                  />
                  <datalist id="exercise-list">
                    {state.exerciseDatabase.map((ex) => (
                      <option key={ex.id} value={ex.name} />
                    ))}
                  </datalist>
                  <input
                    type="number"
                    min={1}
                    value={draftSet.sets}
                    onChange={(e) => setDraftSet((d) => ({ ...d, sets: Number(e.target.value) }))}
                    placeholder="Sets"
                    className="field-input col-span-4 sm:col-span-2 text-xs font-mono"
                  />
                  <input
                    type="text"
                    value={draftSet.reps}
                    onChange={(e) => setDraftSet((d) => ({ ...d, reps: e.target.value }))}
                    placeholder="Reps"
                    className="field-input col-span-4 sm:col-span-2 text-xs font-mono"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={draftSet.weightKg}
                    onChange={(e) => setDraftSet((d) => ({ ...d, weightKg: Number(e.target.value) }))}
                    placeholder="kg"
                    className="field-input col-span-4 sm:col-span-3 text-xs font-mono"
                  />
                </div>
                <button type="button" onClick={addDraftExercise} className="btn-secondary py-1.5 text-[10px]">
                  + Add Exercise
                </button>

                {workoutForm.exercises.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t divider-hairline">
                    {workoutForm.exercises.map((ex) => (
                      <div key={ex.id} className="flex items-center justify-between text-xs bg-surface px-2.5 py-1.5 rounded-[2px]">
                        <span>{ex.exerciseName}</span>
                        <div className="flex items-center gap-2 font-mono">
                          <span>{ex.sets}×{ex.reps} {ex.weightKg > 0 ? `@ ${ex.weightKg}kg` : ''}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setWorkoutForm((f) => ({
                                ...f,
                                exercises: f.exercises.filter((x) => x.id !== ex.id),
                              }))
                            }
                            className="text-subtle hover:text-terracotta"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          <div>
            <label className="field-label">Notes</label>
            <textarea
              rows={2}
              value={workoutForm.notes}
              onChange={(e) => setWorkoutForm((f) => ({ ...f, notes: e.target.value }))}
              className="field-input resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setWorkoutModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Workout
            </button>
          </div>
        </form>
      </Modal>

      {/* Measurements Modal */}
      <Modal
        open={measureModalOpen}
        onClose={() => setMeasureModalOpen(false)}
        eyebrow="Honest Baseline"
        title="Log Body Measurements"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveMeasurement} className="space-y-4">
          <div>
            <label className="field-label">Date</label>
            <input
              type="date"
              required
              value={measureForm.date}
              onChange={(e) => setMeasureForm((f) => ({ ...f, date: e.target.value }))}
              className="field-input"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {(
              [
                ['weightKg', 'Weight (kg)'],
                ['shouldersCm', 'Shoulders (cm)'],
                ['chestCm', 'Chest (cm)'],
                ['waistCm', 'Waist (cm)'],
                ['armsCm', 'Arms (cm)'],
                ['thighsCm', 'Thighs (cm)'],
                ['bodyFatPct', 'Body Fat (%)'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="field-label text-[10px]">{label}</label>
                <input
                  type="number"
                  step="0.1"
                  value={measureForm[key]}
                  onChange={(e) => setMeasureForm((f) => ({ ...f, [key]: e.target.value }))}
                  className="field-input font-mono text-sm"
                />
              </div>
            ))}
          </div>
          <div>
            <label className="field-label">Notes</label>
            <input
              type="text"
              value={measureForm.notes}
              onChange={(e) => setMeasureForm((f) => ({ ...f, notes: e.target.value }))}
              className="field-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setMeasureModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Measurements
            </button>
          </div>
        </form>
      </Modal>

      {/* PR Modal */}
      <Modal
        open={prModalOpen}
        onClose={() => setPrModalOpen(false)}
        eyebrow="New Benchmark"
        title="Add Personal Record"
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!prForm.exercise.trim() || !prForm.record.trim()) return;
            updateState((prev) => ({
              ...prev,
              fitnessPRs: [
                { id: createId('pr'), ...prForm, exercise: prForm.exercise.trim(), record: prForm.record.trim() },
                ...prev.fitnessPRs,
              ],
            }));
            setPrModalOpen(false);
            setPrForm({ exercise: '', record: '', date: todayISO, notes: '' });
            notify('Personal record saved.', 'success');
          }}
          className="space-y-4"
        >
          <div>
            <label className="field-label">Exercise</label>
            <input
              type="text"
              required
              value={prForm.exercise}
              onChange={(e) => setPrForm((f) => ({ ...f, exercise: e.target.value }))}
              placeholder="e.g. Weighted Pull-up"
              className="field-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Record</label>
              <input
                type="text"
                required
                value={prForm.record}
                onChange={(e) => setPrForm((f) => ({ ...f, record: e.target.value }))}
                placeholder="e.g. +15kg × 8"
                className="field-input font-mono"
              />
            </div>
            <div>
              <label className="field-label">Date</label>
              <input
                type="date"
                value={prForm.date}
                onChange={(e) => setPrForm((f) => ({ ...f, date: e.target.value }))}
                className="field-input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setPrModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save PR
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Exercise Modal */}
      <Modal
        open={exModalOpen}
        onClose={() => setExModalOpen(false)}
        eyebrow="Exercise Catalog"
        title="Add Exercise"
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!exForm.name.trim()) return;
            updateState((prev) => ({
              ...prev,
              exerciseDatabase: [
                ...prev.exerciseDatabase,
                {
                  id: createId('ex'),
                  name: exForm.name.trim(),
                  muscleGroup: exForm.muscleGroup.trim() || 'Full Body',
                  equipment: exForm.equipment.trim() || 'Bodyweight',
                  notes: exForm.notes.trim(),
                },
              ],
            }));
            setExModalOpen(false);
            setExForm({ name: '', muscleGroup: '', equipment: '', notes: '' });
            notify('Exercise added to database.', 'success');
          }}
          className="space-y-4"
        >
          <div>
            <label className="field-label">Name</label>
            <input
              type="text"
              required
              value={exForm.name}
              onChange={(e) => setExForm((f) => ({ ...f, name: e.target.value }))}
              className="field-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Muscle Group</label>
              <input
                type="text"
                value={exForm.muscleGroup}
                onChange={(e) => setExForm((f) => ({ ...f, muscleGroup: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Equipment</label>
              <input
                type="text"
                value={exForm.equipment}
                onChange={(e) => setExForm((f) => ({ ...f, equipment: e.target.value }))}
                className="field-input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setExModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Add
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
