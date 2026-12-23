import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Flame,
  Plus,
  RefreshCw,
  Trash2,
  Clock,
  FolderKanban,
  Wallet,
  Target,
  CheckCircle2,
  Sparkles,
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
import { EDITORIAL_QUOTES } from '../data/seed';
import {
  ProgressRing,
  AnimatedCounter,
  StatusPill,
  Reveal,
} from '../components/ui/Primitives';
import {
  calculateDailyOverallStreak,
  cn,
  createId,
  formatDayLabel,
  formatFullDate,
  formatINR,
  formatShortDate,
  getRecentDaysISO,
  getTimeGreeting,
  getTodayISO,
  resolveAssetUrl,
} from '../lib/utils';

export const DashboardPage: React.FC = () => {
  const { state, updateState, setActiveModule, notify, triggerCelebration } = useMihuos();
  const [now, setNow] = useState(() => new Date());
  const [quoteIdx, setQuoteIdx] = useState(() => {
    const dayOfYear = Math.floor(
      (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
    );
    return dayOfYear % EDITORIAL_QUOTES.length;
  });
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('Career');
  const [newTaskPriority, setNewTaskPriority] = useState<'high' | 'medium' | 'low'>('high');

  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const heroImageScale = useTransform(scrollYProgress, [0, 1], [1, 1.06]);

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const todayISO = getTodayISO();
  const widgets = state.settings.widgets;
  const profile = state.settings.profile;

  // Derived real metrics
  const todayPriorities = useMemo(
    () => state.priorities.filter((p) => p.date === todayISO),
    [state.priorities, todayISO]
  );
  const completedTodayPriorities = todayPriorities.filter((p) => p.completed).length;

  const totalHabits = state.habits.length;
  const completedHabitsToday = state.habits.filter((h) => h.completions[todayISO]).length;

  const dailyDenominator = totalHabits + todayPriorities.length;
  const dailyNumerator = completedHabitsToday + completedTodayPriorities;
  const dailyCompletionPct =
    dailyDenominator > 0 ? Math.round((dailyNumerator / dailyDenominator) * 100) : 0;

  const currentStreak = useMemo(
    () => calculateDailyOverallStreak(state.habits, todayISO),
    [state.habits, todayISO]
  );

  const totalStudyHours = useMemo(() => {
    const mins = state.studySessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    return Math.round((mins / 60) * 10) / 10;
  }, [state.studySessions]);

  const todayStudyHours = useMemo(() => {
    const mins = state.studySessions
      .filter((s) => s.date === todayISO)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    return Math.round((mins / 60) * 10) / 10;
  }, [state.studySessions, todayISO]);

  const completedTasksTotal = useMemo(() => {
    const pDone = state.priorities.filter((p) => p.completed).length;
    const projDone = state.projects.reduce(
      (sum, pr) => sum + pr.tasks.filter((t) => t.status === 'Done').length,
      0
    );
    return pDone + projDone;
  }, [state.priorities, state.projects]);

  const activeProjectsCount = state.projects.filter((p) => p.status !== 'Completed').length;

  const totalSaved = useMemo(() => {
    return state.transactions
      .filter((t) => t.type === 'savings')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [state.transactions]);
  const savingsGoal = profile.savingsGoal || 200000;
  const savingsPct = Math.min(100, Math.round((totalSaved / savingsGoal) * 100));

  const weeklyData = useMemo(() => {
    const days = getRecentDaysISO(7, todayISO);
    return days.map((iso) => {
      const doneCount = state.habits.filter((h) => h.completions[iso]).length;
      const habitPct = totalHabits > 0 ? Math.round((doneCount / totalHabits) * 100) : 0;
      const studyMins = state.studySessions
        .filter((s) => s.date === iso)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      return {
        day: formatDayLabel(iso),
        iso,
        habits: habitPct,
        studyHours: Math.round((studyMins / 60) * 10) / 10,
      };
    });
  }, [state.habits, state.studySessions, totalHabits, todayISO]);

  const upcomingMilestones = useMemo(() => {
    const items: Array<{ id: string; title: string; source: string; targetDate: string; module: 'vision' | 'projects' }> = [];
    state.visionCards.forEach((v) => {
      v.milestones.forEach((m) => {
        if (!m.completed) {
          items.push({
            id: m.id,
            title: m.title,
            source: v.category,
            targetDate: m.targetDate || v.targetDate,
            module: 'vision',
          });
        }
      });
    });
    state.projects.forEach((p) => {
      p.milestones.forEach((m) => {
        if (!m.completed) {
          items.push({
            id: m.id,
            title: m.title,
            source: p.name,
            targetDate: m.targetDate || p.deadline,
            module: 'projects',
          });
        }
      });
    });
    return items
      .sort((a, b) => (a.targetDate || '9999').localeCompare(b.targetDate || '9999'))
      .slice(0, 5);
  }, [state.visionCards, state.projects]);

  const handleAddPriority = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    updateState((prev) => ({
      ...prev,
      priorities: [
        {
          id: createId('pri'),
          title,
          category: newTaskCategory,
          completed: false,
          date: todayISO,
          priority: newTaskPriority,
        },
        ...prev.priorities,
      ],
    }));
    setNewTaskTitle('');
    notify('Priority added for today.', 'success');
  };

  const togglePriority = (id: string) => {
    updateState((prev) => ({
      ...prev,
      priorities: prev.priorities.map((p) =>
        p.id === id ? { ...p, completed: !p.completed } : p
      ),
    }));
  };

  const deletePriority = (id: string) => {
    updateState((prev) => ({
      ...prev,
      priorities: prev.priorities.filter((p) => p.id !== id),
    }));
  };

  const toggleHabitToday = (habitId: string) => {
    const beforeDone = state.habits.filter((h) => h.completions[todayISO]).length;
    const habit = state.habits.find((h) => h.id === habitId);
    const willBeDone = habit ? !habit.completions[todayISO] : false;

    updateState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) =>
        h.id === habitId
          ? {
              ...h,
              completions: {
                ...h.completions,
                [todayISO]: !h.completions[todayISO],
              },
            }
          : h
      ),
    }));

    if (willBeDone && beforeDone + 1 === state.habits.length && state.habits.length > 0) {
      triggerCelebration();
      notify('Every daily habit completed. Exceptional discipline.', 'success');
    }
  };

  const activeQuote = EDITORIAL_QUOTES[quoteIdx % EDITORIAL_QUOTES.length];
  const liveClock = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: state.settings.notifications.showLiveSeconds ? '2-digit' : undefined,
    hour12: true,
  });

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Top Editorial Welcome Bar */}
      <Reveal>
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b divider-hairline pb-5">
          <div>
            <p className="eyebrow mb-1.5">
              {formatFullDate(todayISO)}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-charcoal leading-[1.06]">
              {getTimeGreeting(profile.name, profile.greetingStyle)}
            </h1>
          </div>
          <div className="flex items-end gap-6">
            <div className="text-left md:text-right">
              <p className="text-[10px] uppercase tracking-[0.2em] text-subtle mb-1">Local Time</p>
              <p className="font-mono text-2xl sm:text-[26px] font-normal text-charcoal tabular-nums leading-none">
                {liveClock}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('study')}
              className="btn-primary hidden sm:inline-flex"
            >
              Start Focus
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </Reveal>

      {/* Editorial Hero Section */}
      {widgets.hero && (
        <Reveal delay={0.05}>
          <div
            ref={heroRef}
            className="relative overflow-hidden rounded-[2px] border border-hairline shadow-editorial bg-espresso min-h-[340px] sm:min-h-[400px] lg:min-h-[430px] flex items-end"
          >
            <motion.img
              src={resolveAssetUrl('/images/hero.jpg')}
              alt="Sunlit minimalist wooden workspace with journal and espresso"
              style={{ y: heroImageY, scale: heroImageScale }}
              className="absolute inset-0 w-full h-[116%] -top-[8%] object-cover object-center"
            />
            {/* Warm editorial vignette */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(100deg, rgba(27,25,23,0.78) 0%, rgba(27,25,23,0.52) 48%, rgba(27,25,23,0.22) 100%)',
              }}
            />

            <div className="relative z-10 w-full p-6 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
              <div className="max-w-2xl text-[#F6F2EA]">
                <p className="text-[11px] uppercase tracking-[0.24em] text-[#E4DAC9]/85 mb-3">
                  {profile.brandName} · Edition {profile.targetYear}
                </p>
                <h2 className="font-serif text-3xl sm:text-5xl lg:text-[54px] font-medium leading-[1.08] tracking-[-0.015em] text-[#FDFBF7]">
                  Your future is built by what you do today.
                </h2>
                <p className="mt-4 text-sm sm:text-[15px] text-[#E7DED0]/90 max-w-xl leading-relaxed font-light">
                  Show up calmly, track the truth of your effort, and compound quiet progress
                  across career, health, savings, and creative craft.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveModule('habits')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#F6F2EA] text-[#242321] text-[11px] font-medium uppercase tracking-[0.16em] rounded-[2px] hover:bg-white transition-colors"
                  >
                    Today’s Routine
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveModule('vision')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#F6F2EA]/50 text-[#FDFBF7] text-[11px] font-medium uppercase tracking-[0.16em] rounded-[2px] hover:bg-white/10 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    2027 Vision Board
                  </button>
                </div>
              </div>

              {/* Hero Daily Progress Ring */}
              <div className="self-start lg:self-end bg-[#1F1C19]/68 backdrop-blur-md border border-[#F6F2EA]/18 rounded-[2px] px-6 py-5 flex items-center gap-5 text-[#F6F2EA] shrink-0">
                <ProgressRing
                  value={dailyCompletionPct}
                  size={96}
                  strokeWidth={6}
                  color="#D5C1A0"
                  trackColor="rgba(246,242,234,0.18)"
                >
                  <span className="font-serif text-3xl font-medium tabular-nums leading-none text-[#FDFBF7]">
                    <AnimatedCounter value={dailyCompletionPct} format={(v) => `${Math.round(v)}%`} />
                  </span>
                </ProgressRing>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#D9CEBC]/80 mb-1">
                    Daily Completion
                  </p>
                  <p className="text-sm font-medium text-[#FDFBF7] tabular-nums">
                    {dailyNumerator} of {dailyDenominator} complete
                  </p>
                  <p className="mt-1 text-xs text-[#D9CEBC]/80">
                    {completedHabitsToday}/{totalHabits} habits · {completedTodayPriorities}/{todayPriorities.length} priorities
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      )}

      {/* KPI Strip */}
      {widgets.kpiStrip && (
        <Reveal delay={0.08}>
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5">
            {[
              {
                label: 'Consistency Streak',
                value: currentStreak,
                format: (v: number) => `${Math.round(v)}d`,
                sub: currentStreak === 0 ? 'Start today' : 'Active run',
                icon: Flame,
                onClick: () => setActiveModule('habits'),
              },
              {
                label: 'Focused Hours',
                value: totalStudyHours,
                format: (v: number) => `${v.toFixed(1)}h`,
                sub: `${todayStudyHours}h today`,
                icon: Clock,
                onClick: () => setActiveModule('study'),
              },
              {
                label: 'Completed Tasks',
                value: completedTasksTotal,
                format: (v: number) => `${Math.round(v)}`,
                sub: 'Priorities & Studio',
                icon: CheckCircle2,
                onClick: () => setActiveModule('projects'),
              },
              {
                label: 'Active Projects',
                value: activeProjectsCount,
                format: (v: number) => `${Math.round(v)}`,
                sub: 'In Studio',
                icon: FolderKanban,
                onClick: () => setActiveModule('projects'),
              },
              {
                label: 'Savings Progress',
                value: savingsPct,
                format: (v: number) => `${Math.round(v)}%`,
                sub: formatINR(totalSaved),
                icon: Wallet,
                onClick: () => setActiveModule('finance'),
              },
              {
                label: 'Open Milestones',
                value: upcomingMilestones.length,
                format: (v: number) => `${Math.round(v)}`,
                sub: `Goal ${profile.targetYear}`,
                icon: Target,
                onClick: () => setActiveModule('vision'),
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <button
                  key={stat.label}
                  type="button"
                  onClick={stat.onClick}
                  className="editorial-card editorial-card-hover p-4 sm:p-5 text-left group flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] uppercase tracking-[0.16em] text-warm-grey leading-tight">
                      {stat.label}
                    </span>
                    <Icon className="w-3.5 h-3.5 text-olive group-hover:text-espresso transition-colors shrink-0" />
                  </div>
                  <div>
                    <p className="font-serif text-3xl font-medium text-charcoal leading-none tabular-nums">
                      <AnimatedCounter value={stat.value} format={stat.format} />
                    </p>
                    <p className="mt-1.5 text-[11px] text-subtle truncate">{stat.sub}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </Reveal>
      )}

      {/* Main Asymmetrical Grid: Priorities + Weekly Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Today's Priorities */}
        {widgets.priorities && (
          <Reveal delay={0.12} className="lg:col-span-5">
            <div className="editorial-card p-6 h-full flex flex-col">
              <div className="flex items-baseline justify-between mb-5">
                <div>
                  <p className="eyebrow mb-1">Daily Focus</p>
                  <h3 className="font-serif text-2xl font-medium text-charcoal">
                    Today’s Priorities
                  </h3>
                </div>
                <span className="text-xs font-mono text-warm-grey tabular-nums">
                  {completedTodayPriorities}/{todayPriorities.length}
                </span>
              </div>

              <form onSubmit={handleAddPriority} className="mb-5 space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Add a key priority for today..."
                    className="field-input flex-1 text-sm"
                  />
                  <button
                    type="submit"
                    aria-label="Add priority"
                    className="btn-primary px-3.5 shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex gap-2">
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value)}
                    className="field-input py-1.5 text-xs flex-1"
                    aria-label="Priority category"
                  >
                    <option>Career</option>
                    <option>Engineering</option>
                    <option>Projects</option>
                    <option>Health</option>
                    <option>Personal</option>
                    <option>Finance</option>
                  </select>
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as 'high' | 'medium' | 'low')}
                    className="field-input py-1.5 text-xs w-28"
                    aria-label="Priority level"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </form>

              <div className="space-y-2 flex-1">
                {todayPriorities.length === 0 ? (
                  <p className="text-sm text-subtle italic py-6 text-center border border-dashed border-hairline rounded-[2px]">
                    No priorities added for today yet. Choose what matters most.
                  </p>
                ) : (
                  todayPriorities.map((task) => (
                    <motion.div
                      layout
                      key={task.id}
                      className={cn(
                        'group flex items-start gap-3 p-3 rounded-[2px] border transition-colors',
                        task.completed
                          ? 'bg-cream/55 border-hairline'
                          : 'bg-elevated border-hairline hover:border-border-strong'
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => togglePriority(task.id)}
                        aria-label={`Mark "${task.title}" ${task.completed ? 'incomplete' : 'complete'}`}
                        className={cn(
                          'mt-0.5 w-4 h-4 rounded-[2px] border flex items-center justify-center shrink-0 transition-colors',
                          task.completed
                            ? 'bg-olive border-olive text-white'
                            : 'border-border-strong hover:border-espresso'
                        )}
                      >
                        {task.completed && <Check className="w-3 h-3" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p
                          className={cn(
                            'text-sm leading-snug',
                            task.completed ? 'line-through text-warm-grey' : 'text-charcoal'
                          )}
                        >
                          {task.title}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2">
                          <span className="text-[10px] uppercase tracking-[0.12em] text-subtle">
                            {task.category}
                          </span>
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
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deletePriority(task.id)}
                        aria-label={`Delete "${task.title}"`}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-subtle hover:text-terracotta transition-opacity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          </Reveal>
        )}

        {/* Weekly Productivity Summary */}
        {widgets.weeklyChart && (
          <Reveal delay={0.16} className={widgets.priorities ? 'lg:col-span-7' : 'lg:col-span-12'}>
            <div className="editorial-card p-6 h-full flex flex-col">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
                <div>
                  <p className="eyebrow mb-1">Last 7 Days</p>
                  <h3 className="font-serif text-2xl font-medium text-charcoal">
                    Weekly Productivity Summary
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModule('analytics')}
                  className="btn-ghost text-[11px] uppercase tracking-[0.14em]"
                >
                  Full Analytics <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="h-[250px] w-full flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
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
                      domain={[0, 100]}
                      unit="%"
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-strong)',
                        borderRadius: '2px',
                        fontSize: '12px',
                        color: 'var(--text-primary)',
                      }}
                      formatter={(val: number, name: string) =>
                        name === 'habits' ? [`${val}%`, 'Habit Completion'] : [`${val} hrs`, 'Study Hours']
                      }
                    />
                    <Bar
                      dataKey="habits"
                      fill="var(--accent-olive)"
                      radius={[2, 2, 0, 0]}
                      maxBarSize={38}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-4 pt-4 border-t divider-hairline flex flex-wrap items-center justify-between gap-3 text-xs text-warm-grey">
                <span>
                  Study logged this week:{' '}
                  <strong className="text-charcoal font-medium tabular-nums">
                    {weeklyData.reduce((s, d) => s + d.studyHours, 0).toFixed(1)} hrs
                  </strong>{' '}
                  / {profile.weeklyStudyGoalHours}h goal
                </span>
                <span>
                  Avg habit consistency:{' '}
                  <strong className="text-charcoal font-medium tabular-nums">
                    {Math.round(weeklyData.reduce((s, d) => s + d.habits, 0) / 7)}%
                  </strong>
                </span>
              </div>
            </div>
          </Reveal>
        )}
      </div>

      {/* Bottom Row: Habit Snapshot, Savings Progress, Upcoming Milestones */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {widgets.habitSnapshot && (
          <Reveal delay={0.18} className="lg:col-span-5">
            <div className="editorial-card p-6 h-full">
              <div className="flex items-baseline justify-between mb-4">
                <div>
                  <p className="eyebrow mb-1">Quick Check-in</p>
                  <h3 className="font-serif text-2xl font-medium text-charcoal">Daily Habits</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModule('habits')}
                  className="btn-ghost text-[11px] uppercase tracking-[0.14em]"
                >
                  Open Tracker <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {state.habits.slice(0, 8).map((habit) => {
                  const done = Boolean(habit.completions[todayISO]);
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      onClick={() => toggleHabitToday(habit.id)}
                      className={cn(
                        'flex items-center gap-2.5 px-3 py-2.5 text-left rounded-[2px] border text-xs transition-all',
                        done
                          ? 'bg-[var(--accent-olive-soft)] border-olive/30 text-charcoal'
                          : 'bg-elevated border-hairline text-warm-grey hover:border-border-strong hover:text-charcoal'
                      )}
                    >
                      <span
                        className={cn(
                          'w-4 h-4 rounded-[2px] border flex items-center justify-center shrink-0 transition-colors',
                          done ? 'bg-olive border-olive text-white' : 'border-border-strong'
                        )}
                      >
                        {done && <Check className="w-2.5 h-2.5" />}
                      </span>
                      <span className={cn('truncate', done && 'line-through opacity-75')}>
                        {habit.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </Reveal>
        )}

        {widgets.savingsSnapshot && (
          <Reveal delay={0.2} className="lg:col-span-3">
            <div className="editorial-card p-6 h-full flex flex-col justify-between">
              <div>
                <p className="eyebrow mb-1">2027 Foundation</p>
                <h3 className="font-serif text-2xl font-medium text-charcoal mb-4">Savings Goal</h3>
                <div className="flex justify-center py-2">
                  <ProgressRing
                    value={savingsPct}
                    size={128}
                    strokeWidth={7}
                    color="var(--accent-brass)"
                  >
                    <span className="font-serif text-3xl font-medium text-charcoal tabular-nums">
                      {savingsPct}%
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.14em] text-subtle mt-0.5">
                      of target
                    </span>
                  </ProgressRing>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t divider-hairline space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-warm-grey">Saved</span>
                  <span className="font-mono font-medium text-charcoal tabular-nums">
                    {formatINR(totalSaved)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-warm-grey">Target</span>
                  <span className="font-mono text-warm-grey tabular-nums">
                    {formatINR(savingsGoal)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModule('finance')}
                  className="btn-secondary w-full mt-3 py-2 text-[10px]"
                >
                  Open Finance Ledger
                </button>
              </div>
            </div>
          </Reveal>
        )}

        {widgets.milestones && (
          <Reveal delay={0.22} className="lg:col-span-4">
            <div className="editorial-card p-6 h-full flex flex-col">
              <div className="flex items-baseline justify-between mb-4">
                <div>
                  <p className="eyebrow mb-1">Horizon</p>
                  <h3 className="font-serif text-2xl font-medium text-charcoal">
                    Upcoming Milestones
                  </h3>
                </div>
              </div>
              <div className="space-y-2.5 flex-1">
                {upcomingMilestones.length === 0 ? (
                  <p className="text-sm text-subtle italic py-6 text-center">
                    All current milestones completed.
                  </p>
                ) : (
                  upcomingMilestones.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setActiveModule(m.module)}
                      className="w-full text-left flex items-start justify-between gap-3 py-2.5 border-b divider-hairline last:border-b-0 hover:bg-cream/40 px-1.5 -mx-1.5 rounded-[2px] transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm text-charcoal truncate">{m.title}</p>
                        <p className="text-[11px] text-subtle mt-0.5">{m.source}</p>
                      </div>
                      <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-warm-grey shrink-0 mt-0.5">
                        {formatShortDate(m.targetDate)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          </Reveal>
        )}
      </div>

      {/* Editorial Quote Ribbon */}
      {widgets.quote && (
        <Reveal delay={0.24}>
          <div className="border-t border-b divider-hairline py-8 px-4 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-cream/35">
            <blockquote className="max-w-3xl">
              <p className="font-serif italic text-2xl sm:text-[26px] text-charcoal leading-snug">
                “{activeQuote.text}”
              </p>
              <footer className="mt-2 text-[11px] uppercase tracking-[0.2em] text-warm-grey">
                — {activeQuote.author}
              </footer>
            </blockquote>
            <button
              type="button"
              onClick={() => setQuoteIdx((i) => (i + 1) % EDITORIAL_QUOTES.length)}
              className="btn-ghost self-start sm:self-center text-[11px] uppercase tracking-[0.14em] shrink-0"
              aria-label="Show next quote"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Next Quote
            </button>
          </div>
        </Reveal>
      )}
    </div>
  );
};
