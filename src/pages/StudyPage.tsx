import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  BookOpen,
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
import { STUDY_SUBJECTS } from '../data/seed';
import type { StudySession, StudySubject } from '../types';
import {
  SectionHeader,
  ProgressRing,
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
} from '../lib/utils';
import { playChime } from '../lib/sound';

type TimerMode = 'focus' | 'short' | 'long';

export const StudyPage: React.FC = () => {
  const { state, updateState, notify, triggerCelebration } = useMihuos();
  const todayISO = getTodayISO();

  const [mode, setMode] = useState<TimerMode>('focus');
  const [durations, setDurations] = useState({ focus: 25, short: 5, long: 15 });
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<StudySubject>('Java');
  const [distractions, setDistractions] = useState(0);
  const [sessionNote, setSessionNote] = useState('');
  const [manualModalOpen, setManualModalOpen] = useState(false);

  const [manualForm, setManualForm] = useState({
    subject: 'Java' as StudySubject,
    date: todayISO,
    startTime: '09:00',
    durationMinutes: 45,
    distractions: 0,
    notes: '',
  });

  const startedAtRef = useRef<string | null>(null);
  const totalDurationSeconds = durations[mode] * 60;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          handleTimerFinish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mode, selectedSubject, distractions, sessionNote, durations]);

  const handleTimerFinish = () => {
    if (mode === 'focus') {
      const nowTime =
        startedAtRef.current ||
        new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      const newSession: StudySession = {
        id: createId('stu'),
        subject: selectedSubject,
        date: getTodayISO(),
        startTime: nowTime,
        durationMinutes: durations.focus,
        mode: 'Pomodoro',
        distractions,
        notes: sessionNote.trim() || undefined,
      };
      updateState((prev) => ({
        ...prev,
        studySessions: [newSession, ...prev.studySessions],
      }));
      startedAtRef.current = null;
      setDistractions(0);
      setSessionNote('');
      triggerCelebration();
      notify(`Focus session logged: ${durations.focus}m on ${selectedSubject}.`, 'success');
    } else {
      if (state.settings.notifications.focusSound) playChime('focus');
      notify('Break complete. Ready when you are.', 'neutral');
    }
  };

  const switchMode = (next: TimerMode) => {
    setRunning(false);
    setMode(next);
    setSecondsLeft(durations[next] * 60);
    startedAtRef.current = null;
  };

  const handleCustomDuration = (key: TimerMode, value: number) => {
    const safe = Math.max(1, Math.min(180, value || 1));
    setDurations((d) => ({ ...d, [key]: safe }));
    if (mode === key && !running) {
      setSecondsLeft(safe * 60);
    }
  };

  const togglePlay = () => {
    if (!running) {
      if (secondsLeft === 0) setSecondsLeft(totalDurationSeconds);
      if (!startedAtRef.current) {
        startedAtRef.current = new Date().toLocaleTimeString('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
        });
      }
      setRunning(true);
    } else {
      setRunning(false);
    }
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(durations[mode] * 60);
    startedAtRef.current = null;
    setDistractions(0);
  };

  const savePartialSession = () => {
    const elapsedMin = Math.round((totalDurationSeconds - secondsLeft) / 60);
    if (elapsedMin < 1) {
      notify('Run the timer at least 1 minute before logging.', 'warning');
      return;
    }
    const entry: StudySession = {
      id: createId('stu'),
      subject: selectedSubject,
      date: todayISO,
      startTime:
        startedAtRef.current ||
        new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      durationMinutes: elapsedMin,
      mode: 'Deep Work',
      distractions,
      notes: sessionNote.trim() || undefined,
    };
    updateState((prev) => ({
      ...prev,
      studySessions: [entry, ...prev.studySessions],
    }));
    resetTimer();
    setSessionNote('');
    notify(`Logged ${elapsedMin}m session on ${selectedSubject}.`, 'success');
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(1, Number(manualForm.durationMinutes) || 0);
    const entry: StudySession = {
      id: createId('stu'),
      subject: manualForm.subject,
      date: manualForm.date,
      startTime: manualForm.startTime,
      durationMinutes: mins,
      mode: 'Manual',
      distractions: Math.max(0, Number(manualForm.distractions) || 0),
      notes: manualForm.notes.trim() || undefined,
    };
    updateState((prev) => ({
      ...prev,
      studySessions: [entry, ...prev.studySessions],
    }));
    setManualModalOpen(false);
    setManualForm((f) => ({ ...f, notes: '', distractions: 0 }));
    notify(`Added ${mins}m ${manualForm.subject} session.`, 'success');
  };

  const deleteSession = (id: string) => {
    updateState((prev) => ({
      ...prev,
      studySessions: prev.studySessions.filter((s) => s.id !== id),
    }));
    notify('Study session removed.', 'neutral');
  };

  const formatMMSS = (s: number) => {
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  const timerPct =
    totalDurationSeconds > 0
      ? Math.round(((totalDurationSeconds - secondsLeft) / totalDurationSeconds) * 100)
      : 0;

  // Week analytics
  const weekStart = getStartOfWeekISO(todayISO);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }).map((_, i) => addDaysISO(weekStart, i)),
    [weekStart]
  );

  const weeklyChartData = useMemo(() => {
    return weekDays.map((iso) => {
      const mins = state.studySessions
        .filter((s) => s.date === iso)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      return {
        day: formatDayLabel(iso),
        iso,
        hours: Math.round((mins / 60) * 10) / 10,
      };
    });
  }, [weekDays, state.studySessions]);

  const weeklyHours = useMemo(
    () => Math.round(weeklyChartData.reduce((s, d) => s + d.hours, 0) * 10) / 10,
    [weeklyChartData]
  );

  const todayHours = useMemo(() => {
    const mins = state.studySessions
      .filter((s) => s.date === todayISO)
      .reduce((s, e) => s + e.durationMinutes, 0);
    return Math.round((mins / 60) * 10) / 10;
  }, [state.studySessions, todayISO]);

  const totalDistractions = useMemo(
    () => state.studySessions.reduce((s, e) => s + e.distractions, 0),
    [state.studySessions]
  );

  const subjectBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    state.studySessions.forEach((s) => {
      map.set(s.subject, (map.get(s.subject) || 0) + s.durationMinutes);
    });
    return Array.from(map.entries())
      .map(([subject, mins]) => ({ subject, hours: Math.round((mins / 60) * 10) / 10 }))
      .sort((a, b) => b.hours - a.hours);
  }, [state.studySessions]);

  const weeklyGoal = state.settings.profile.weeklyStudyGoalHours || 24;
  const weeklyGoalPct = Math.min(100, Math.round((weeklyHours / weeklyGoal) * 100));

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Deep Work Studio"
        title="Study & Focus Center"
        subtitle="Protect uninterrupted hours across backend engineering, computer science, AI security, and creative craft."
        actions={
          <button
            type="button"
            onClick={() => setManualModalOpen(true)}
            className="btn-secondary"
          >
            <Plus className="w-3.5 h-3.5" />
            Log Manual Session
          </button>
        }
      />

      {/* Timer & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Reveal className="lg:col-span-7">
          <div className="editorial-card p-6 sm:p-8 flex flex-col items-center text-center">
            {/* Mode Switcher */}
            <div className="inline-flex border border-hairline bg-cream/60 rounded-[2px] p-1 mb-7">
              {(
                [
                  { id: 'focus', label: 'Focus' },
                  { id: 'short', label: 'Short Break' },
                  { id: 'long', label: 'Long Break' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => switchMode(m.id)}
                  className={cn(
                    'px-4 py-1.5 text-[11px] uppercase tracking-[0.14em] rounded-[2px] transition-colors',
                    mode === m.id
                      ? 'bg-espresso text-ivory'
                      : 'text-warm-grey hover:text-charcoal'
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <ProgressRing
              value={timerPct}
              size={240}
              strokeWidth={8}
              color={mode === 'focus' ? 'var(--accent-espresso)' : 'var(--accent-olive)'}
            >
              <p className="text-[10px] uppercase tracking-[0.22em] text-subtle mb-2">
                {mode === 'focus' ? selectedSubject : mode === 'short' ? 'Rest' : 'Recharge'}
              </p>
              <p className="font-mono text-5xl sm:text-[56px] font-light text-charcoal tabular-nums leading-none">
                {formatMMSS(secondsLeft)}
              </p>
              {mode === 'focus' && distractions > 0 && (
                <p className="mt-2.5 text-[11px] text-terracotta font-mono">
                  {distractions} distraction{distractions > 1 ? 's' : ''}
                </p>
              )}
            </ProgressRing>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={togglePlay} className="btn-primary px-7 py-3">
                {running ? (
                  <>
                    <Pause className="w-4 h-4" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    {secondsLeft < totalDurationSeconds && secondsLeft > 0 ? 'Resume' : 'Start Focus'}
                  </>
                )}
              </button>
              <button type="button" onClick={resetTimer} className="btn-secondary py-3">
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
              {mode === 'focus' && (
                <>
                  <button
                    type="button"
                    onClick={() => setDistractions((d) => d + 1)}
                    className="btn-secondary py-3 text-terracotta border-terracotta/30 hover:bg-terracotta/10"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    +1 Distraction
                  </button>
                  {secondsLeft < totalDurationSeconds && (
                    <button
                      type="button"
                      onClick={savePartialSession}
                      className="btn-ghost text-olive uppercase tracking-[0.14em] text-[11px]"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Save Now
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Subject & Notes */}
            <div className="w-full max-w-lg mt-8 pt-6 border-t divider-hairline grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              <div>
                <label className="field-label">Active Subject</label>
                <select
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value as StudySubject)}
                  className="field-input text-sm"
                >
                  {STUDY_SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label">Session Intent</label>
                <input
                  type="text"
                  value={sessionNote}
                  onChange={(e) => setSessionNote(e.target.value)}
                  placeholder="e.g. Trees recursion practice"
                  className="field-input text-sm"
                />
              </div>
            </div>

            {/* Custom durations */}
            <div className="w-full max-w-lg mt-4 grid grid-cols-3 gap-3 text-left">
              <div>
                <label className="field-label text-[10px]">Focus (min)</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={durations.focus}
                  onChange={(e) => handleCustomDuration('focus', Number(e.target.value))}
                  className="field-input py-1.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="field-label text-[10px]">Short (min)</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={durations.short}
                  onChange={(e) => handleCustomDuration('short', Number(e.target.value))}
                  className="field-input py-1.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="field-label text-[10px]">Long (min)</label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={durations.long}
                  onChange={(e) => handleCustomDuration('long', Number(e.target.value))}
                  className="field-input py-1.5 text-xs font-mono"
                />
              </div>
            </div>
          </div>
        </Reveal>

        {/* Right Side: Goals & Stats */}
        <Reveal delay={0.06} className="lg:col-span-5 flex flex-col gap-6">
          <div className="editorial-card p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="eyebrow mb-1">Weekly Target</p>
                <h3 className="font-serif text-2xl font-medium text-charcoal">Study Goal</h3>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-subtle">Goal</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={weeklyGoal}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        profile: {
                          ...prev.settings.profile,
                          weeklyStudyGoalHours: Math.max(1, Number(e.target.value) || 1),
                        },
                      },
                    }))
                  }
                  className="field-input w-16 py-1 px-2 text-xs font-mono text-center"
                />
                <span className="text-[11px] text-subtle">h</span>
              </div>
            </div>
            <div className="flex items-center gap-5">
              <ProgressRing value={weeklyGoalPct} size={92} strokeWidth={6} color="var(--accent-brass)">
                <span className="font-serif text-2xl text-charcoal tabular-nums">
                  {weeklyGoalPct}%
                </span>
              </ProgressRing>
              <div className="space-y-1 text-sm">
                <p className="text-charcoal font-medium tabular-nums">
                  {weeklyHours}h <span className="text-warm-grey font-normal">of {weeklyGoal}h</span>
                </p>
                <p className="text-xs text-warm-grey tabular-nums">Today: {todayHours} hrs</p>
                <p className="text-xs text-subtle tabular-nums">
                  Total sessions: {state.studySessions.length} · Distractions: {totalDistractions}
                </p>
              </div>
            </div>
          </div>

          <div className="editorial-card p-6 flex-1">
            <p className="eyebrow mb-1">This Week</p>
            <h3 className="font-serif text-2xl font-medium text-charcoal mb-4">Daily Hours</h3>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyChartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="2 4" stroke="var(--border-hairline)" vertical={false} />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                    axisLine={false}
                    tickLine={false}
                    unit="h"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: '2px',
                      fontSize: '12px',
                    }}
                    formatter={(v: number) => [`${v} hrs`, 'Focused']}
                  />
                  <Bar dataKey="hours" fill="var(--accent-olive)" radius={[2, 2, 0, 0]} maxBarSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Interactive Weekly Study Calendar */}
      <Reveal delay={0.08}>
        <div className="editorial-card p-6">
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <p className="eyebrow mb-1">Current Week</p>
              <h3 className="font-serif text-2xl font-medium text-charcoal">
                Weekly Study Calendar
              </h3>
            </div>
            <span className="text-xs font-mono text-subtle">
              {formatShortDate(weekDays[0])} — {formatShortDate(weekDays[6])}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {weekDays.map((iso) => {
              const sessions = state.studySessions.filter((s) => s.date === iso);
              const dayMins = sessions.reduce((s, e) => s + e.durationMinutes, 0);
              const isToday = iso === todayISO;
              return (
                <div
                  key={iso}
                  className={cn(
                    'p-3 rounded-[2px] border min-h-[140px] flex flex-col',
                    isToday ? 'border-espresso bg-cream/40' : 'border-hairline bg-elevated/60'
                  )}
                >
                  <div className="flex items-baseline justify-between mb-2 pb-1.5 border-b divider-hairline">
                    <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-charcoal">
                      {formatDayLabel(iso)}
                    </span>
                    <span className="text-[10px] font-mono text-warm-grey">
                      {formatShortDate(iso)}
                    </span>
                  </div>
                  <div className="space-y-1.5 flex-1">
                    {sessions.length === 0 ? (
                      <p className="text-[11px] text-subtle italic mt-3">No sessions</p>
                    ) : (
                      sessions.map((s) => (
                        <div
                          key={s.id}
                          className="p-2 rounded-[2px] bg-surface border border-hairline text-[11px]"
                        >
                          <p className="font-medium text-charcoal truncate">{s.subject}</p>
                          <p className="text-[10px] font-mono text-warm-grey">
                            {s.startTime} · {s.durationMinutes}m
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                  {dayMins > 0 && (
                    <p className="mt-2 pt-1.5 border-t divider-hairline text-[10px] font-mono text-olive">
                      {(dayMins / 60).toFixed(1)} hrs total
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </Reveal>

      {/* Subject Breakdown + History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 editorial-card p-6">
          <p className="eyebrow mb-1">Allocation</p>
          <h3 className="font-serif text-2xl font-medium text-charcoal mb-4">Hours by Subject</h3>
          {subjectBreakdown.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="w-5 h-5" />}
              title="No sessions recorded yet"
              description="Complete a Pomodoro cycle or log a manual session to see your subject breakdown."
              className="py-8"
            />
          ) : (
            <div className="space-y-3">
              {subjectBreakdown.map((item) => {
                const max = subjectBreakdown[0].hours || 1;
                return (
                  <div key={item.subject}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-charcoal font-medium">{item.subject}</span>
                      <span className="font-mono text-warm-grey tabular-nums">{item.hours} hrs</span>
                    </div>
                    <div className="h-[4px] bg-cream rounded-full overflow-hidden">
                      <div
                        className="h-full bg-espresso"
                        style={{ width: `${(item.hours / max) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 editorial-card p-6">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <p className="eyebrow mb-1">Logbook</p>
              <h3 className="font-serif text-2xl font-medium text-charcoal">Session History</h3>
            </div>
            <span className="text-xs font-mono text-subtle">
              {state.studySessions.length} entries
            </span>
          </div>
          {state.studySessions.length === 0 ? (
            <EmptyState
              icon={<Clock className="w-5 h-5" />}
              title="Your focus archive is ready"
              description="Every completed Pomodoro or deep work block is recorded here with duration, subject, and distraction count."
              action={
                <button
                  type="button"
                  onClick={() => setManualModalOpen(true)}
                  className="btn-secondary"
                >
                  Log First Session
                </button>
              }
              className="py-8"
            />
          ) : (
            <div className="divide-y divider-hairline max-h-[380px] overflow-y-auto">
              {state.studySessions.map((s) => (
                <div key={s.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-charcoal">{s.subject}</p>
                      <StatusPill tone="neutral" className="py-0 px-1.5 text-[9px]">
                        {s.mode}
                      </StatusPill>
                      {s.distractions > 0 && (
                        <span className="text-[10px] font-mono text-terracotta">
                          {s.distractions} dist.
                        </span>
                      )}
                    </div>
                    {s.notes && <p className="text-xs text-warm-grey mt-0.5">{s.notes}</p>}
                    <p className="text-[11px] font-mono text-subtle mt-1">
                      {formatShortDate(s.date)} · {s.startTime}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-sm font-medium text-espresso tabular-nums">
                      {s.durationMinutes}m
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteSession(s.id)}
                      aria-label="Delete session"
                      className="text-subtle hover:text-terracotta p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Manual Log Modal */}
      <Modal
        open={manualModalOpen}
        onClose={() => setManualModalOpen(false)}
        eyebrow="Focus Archive"
        title="Log Manual Study Session"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleAddManual} className="space-y-4">
          <div>
            <label className="field-label">Subject</label>
            <select
              value={manualForm.subject}
              onChange={(e) => setManualForm((f) => ({ ...f, subject: e.target.value as StudySubject }))}
              className="field-input"
            >
              {STUDY_SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Date</label>
              <input
                type="date"
                required
                value={manualForm.date}
                onChange={(e) => setManualForm((f) => ({ ...f, date: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Start Time</label>
              <input
                type="time"
                value={manualForm.startTime}
                onChange={(e) => setManualForm((f) => ({ ...f, startTime: e.target.value }))}
                className="field-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Duration (minutes)</label>
              <input
                type="number"
                required
                min={1}
                max={720}
                value={manualForm.durationMinutes}
                onChange={(e) =>
                  setManualForm((f) => ({ ...f, durationMinutes: Number(e.target.value) }))
                }
                className="field-input font-mono"
              />
            </div>
            <div>
              <label className="field-label">Distractions</label>
              <input
                type="number"
                min={0}
                max={99}
                value={manualForm.distractions}
                onChange={(e) =>
                  setManualForm((f) => ({ ...f, distractions: Number(e.target.value) }))
                }
                className="field-input font-mono"
              />
            </div>
          </div>
          <div>
            <label className="field-label">Notes</label>
            <textarea
              rows={2}
              value={manualForm.notes}
              onChange={(e) => setManualForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="What did you master or build?"
              className="field-input resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setManualModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Session
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
