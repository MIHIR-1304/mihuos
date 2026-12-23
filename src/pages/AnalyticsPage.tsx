import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useMihuos } from '../store/useMihuosStore';
import { SectionHeader, ProgressRing, Reveal } from '../components/ui/Primitives';
import {
  cn,
  downloadTextFile,
  formatINR,
  formatShortDate,
  getRecentDaysISO,
  getTodayISO,
  toCSV,
} from '../lib/utils';

type RangeKey = 7 | 30 | 90;

export const AnalyticsPage: React.FC = () => {
  const { state, notify } = useMihuos();
  const todayISO = getTodayISO();
  const [range, setRange] = useState<RangeKey>(30);

  const days = useMemo(() => getRecentDaysISO(range, todayISO), [range, todayISO]);
  const heatmapDays = useMemo(() => getRecentDaysISO(84, todayISO), [todayISO]);

  // Habit & Study trend
  const dailyTrend = useMemo(() => {
    return days.map((iso) => {
      const done = state.habits.filter((h) => h.completions[iso]).length;
      const habitPct = state.habits.length ? Math.round((done / state.habits.length) * 100) : 0;
      const studyHours =
        Math.round(
          (state.studySessions
            .filter((s) => s.date === iso)
            .reduce((sum, s) => sum + s.durationMinutes, 0) /
            60) *
            10
        ) / 10;
      const trained = state.workouts.some((w) => !w.isRestDay && w.date === iso) ? 1 : 0;
      return {
        label: range === 7 ? formatShortDate(iso) : iso.slice(5),
        iso,
        habitPct,
        studyHours,
        trained,
      };
    });
  }, [days, range, state.habits, state.studySessions, state.workouts]);

  const avgHabitPct = useMemo(() => {
    if (dailyTrend.length === 0) return 0;
    return Math.round(dailyTrend.reduce((s, d) => s + d.habitPct, 0) / dailyTrend.length);
  }, [dailyTrend]);

  const totalStudyInRange = useMemo(
    () => Math.round(dailyTrend.reduce((s, d) => s + d.studyHours, 0) * 10) / 10,
    [dailyTrend]
  );

  const workoutsInRange = useMemo(
    () => dailyTrend.reduce((s, d) => s + d.trained, 0),
    [dailyTrend]
  );

  const dsaSolved = state.dsaProblems.filter((p) => p.solved).length;
  const dsaBreakdown = [
    { level: 'Easy', count: state.dsaProblems.filter((p) => p.solved && p.difficulty === 'Easy').length },
    { level: 'Medium', count: state.dsaProblems.filter((p) => p.solved && p.difficulty === 'Medium').length },
    { level: 'Hard', count: state.dsaProblems.filter((p) => p.solved && p.difficulty === 'Hard').length },
  ];

  const projectData = state.projects.map((p) => {
    const pct = p.tasks.length
      ? Math.round((p.tasks.filter((t) => t.status === 'Done').length / p.tasks.length) * 100)
      : 0;
    return {
      name: p.name.length > 16 ? p.name.slice(0, 14) + '…' : p.name,
      completion: pct,
    };
  });

  const totalSaved = state.transactions
    .filter((t) => t.type === 'savings')
    .reduce((s, t) => s + t.amount, 0);
  const savingsTarget = state.settings.profile.savingsGoal || 200000;
  const savingsPct = Math.min(100, Math.round((totalSaved / savingsTarget) * 100));

  const handleExportJSON = () => {
    const report = {
      exportedAt: new Date().toISOString(),
      rangeDays: range,
      summary: {
        averageHabitConsistencyPct: avgHabitPct,
        studyHoursInRange: totalStudyInRange,
        workoutsInRange,
        dsaProblemsSolvedTotal: dsaSolved,
        totalSavedINR: totalSaved,
        savingsGoalINR: savingsTarget,
        journalEntriesTotal: state.journalEntries.length,
      },
      dailyTrend,
      dsaBreakdown,
      projectCompletion: projectData,
    };
    downloadTextFile(`mihuos-report-${todayISO}.json`, JSON.stringify(report, null, 2));
    notify('JSON analytics report downloaded.', 'success');
  };

  const handleExportCSV = () => {
    const rows = dailyTrend.map((d) => ({
      date: d.iso,
      habit_completion_pct: d.habitPct,
      study_hours: d.studyHours,
      workout_logged: d.trained ? 'yes' : 'no',
    }));
    downloadTextFile(
      `mihuos-daily-metrics-${todayISO}.csv`,
      toCSV(rows, ['date', 'habit_completion_pct', 'study_hours', 'workout_logged']),
      'text/csv;charset=utf-8'
    );
    notify('CSV analytics report downloaded.', 'success');
  };

  const heatColor = (score: number) => {
    if (score === 0) return 'var(--bg-surface-alt)';
    if (score === 1) return 'rgba(111, 110, 87, 0.3)';
    if (score === 2) return 'rgba(111, 110, 87, 0.62)';
    return 'var(--accent-espresso)';
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Calculated From Real Records"
        title="Analytics & Reports"
        subtitle="Zero simulated numbers. Every chart reflects only what you have checked off, studied, lifted, saved, or built."
        actions={
          <>
            <button type="button" onClick={handleExportCSV} className="btn-secondary">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button type="button" onClick={handleExportJSON} className="btn-primary">
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
          </>
        }
      />

      {/* Range Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex border border-hairline bg-surface rounded-[2px] p-1">
          {([7, 30, 90] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={cn(
                'px-4 py-1.5 text-[11px] uppercase tracking-[0.14em] rounded-[2px] transition-colors',
                range === r ? 'bg-espresso text-ivory' : 'text-warm-grey hover:text-charcoal'
              )}
            >
              {r} Days
            </button>
          ))}
        </div>
        <span className="text-xs font-mono text-subtle">
          {formatShortDate(days[0])} — {formatShortDate(todayISO)}
        </span>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Avg Habit Score', value: `${avgHabitPct}%`, sub: `${range}-day mean` },
          { label: 'Study Volume', value: `${totalStudyInRange}h`, sub: `${state.studySessions.length} total sessions` },
          { label: 'DSA Solved', value: String(dsaSolved), sub: `${state.dsaProblems.length} tracked` },
          { label: 'Workouts', value: String(workoutsInRange), sub: `past ${range} days` },
          { label: 'Journal Entries', value: String(state.journalEntries.length), sub: 'total reflections' },
        ].map((kpi) => (
          <div key={kpi.label} className="editorial-card p-5">
            <p className="eyebrow text-[10px] mb-2">{kpi.label}</p>
            <p className="font-serif text-4xl font-medium text-charcoal tabular-nums leading-none">
              {kpi.value}
            </p>
            <p className="text-[11px] text-subtle mt-1.5">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Habit Consistency & Study Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Reveal className="editorial-card p-6">
          <p className="eyebrow mb-1">Consistency Trend</p>
          <h3 className="font-serif text-2xl font-medium text-charcoal mb-4">
            Daily Habit Completion (%)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyTrend} margin={{ left: -16, right: 12 }}>
                <CartesianGrid strokeDasharray="2 4" stroke="var(--border-hairline)" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
                  interval="preserveStartEnd"
                />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '2px',
                    fontSize: '12px',
                  }}
                  formatter={(v: number) => [`${v}%`, 'Habit Score']}
                />
                <Line
                  type="monotone"
                  dataKey="habitPct"
                  stroke="var(--accent-olive)"
                  strokeWidth={2}
                  dot={range === 7 ? { r: 4 } : false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Reveal>

        <Reveal delay={0.05} className="editorial-card p-6">
          <p className="eyebrow mb-1">Deep Work Output</p>
          <h3 className="font-serif text-2xl font-medium text-charcoal mb-4">
            Daily Study Hours
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyTrend} margin={{ left: -18, right: 12 }}>
                <CartesianGrid strokeDasharray="2 4" stroke="var(--border-hairline)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
                  interval="preserveStartEnd"
                />
                <YAxis unit="h" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '2px',
                    fontSize: '12px',
                  }}
                  formatter={(v: number) => [`${v} hrs`, 'Focused']}
                />
                <Bar dataKey="studyHours" fill="var(--accent-espresso)" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Reveal>
      </div>

      {/* Bottom Analytical Trio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 editorial-card p-6">
          <p className="eyebrow mb-1">Interview Prep</p>
          <h3 className="font-serif text-2xl font-medium text-charcoal mb-4">DSA Solved Mix</h3>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dsaBreakdown} margin={{ left: -24, right: 12 }}>
                <CartesianGrid strokeDasharray="2 4" stroke="var(--border-hairline)" vertical={false} />
                <XAxis dataKey="level" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '2px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="var(--accent-brass)" radius={[2, 2, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 editorial-card p-6">
          <p className="eyebrow mb-1">Studio Execution</p>
          <h3 className="font-serif text-2xl font-medium text-charcoal mb-4">Project Completion</h3>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projectData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="2 4" stroke="var(--border-hairline)" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} />
                <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '2px',
                    fontSize: '12px',
                  }}
                  formatter={(v: number) => [`${v}%`, 'Tasks Done']}
                />
                <Bar dataKey="completion" fill="var(--accent-olive)" radius={[0, 2, 2, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-3 editorial-card p-6 flex flex-col items-center justify-center text-center">
          <p className="eyebrow mb-3">Savings Reserve</p>
          <ProgressRing value={savingsPct} size={132} strokeWidth={7} color="var(--accent-brass)">
            <span className="font-serif text-3xl text-charcoal tabular-nums">{savingsPct}%</span>
          </ProgressRing>
          <p className="mt-4 font-mono text-sm text-charcoal tabular-nums">{formatINR(totalSaved)}</p>
          <p className="text-[11px] text-subtle tabular-nums">of {formatINR(savingsTarget)}</p>
        </div>
      </div>

      {/* Combined Life Activity Heatmap */}
      <div className="editorial-card p-6">
        <p className="eyebrow mb-1">12-Week Holistic View</p>
        <h3 className="font-serif text-2xl font-medium text-charcoal mb-4">
          Combined Activity Heatmap
        </h3>
        <div className="overflow-x-auto pb-1">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-max">
            {heatmapDays.map((iso) => {
              const hasHabit = state.habits.some((h) => h.completions[iso]);
              const hasStudy = state.studySessions.some((s) => s.date === iso);
              const hasWorkout = state.workouts.some((w) => !w.isRestDay && w.date === iso);
              const score = (hasHabit ? 1 : 0) + (hasStudy ? 1 : 0) + (hasWorkout ? 1 : 0);
              return (
                <div
                  key={iso}
                  title={`${iso} · Habits: ${hasHabit ? '✓' : '—'}, Study: ${hasStudy ? '✓' : '—'}, Workout: ${hasWorkout ? '✓' : '—'}`}
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[2px]"
                  style={{ backgroundColor: heatColor(score) }}
                />
              );
            })}
          </div>
        </div>
        <p className="text-[11px] text-subtle mt-3">
          Intensity reflects daily overlap across habits, study sessions, and logged workouts.
        </p>
      </div>
    </div>
  );
};
