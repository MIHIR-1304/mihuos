import React, { useMemo, useState } from 'react';
import {
  Plus,
  Check,
  ExternalLink,
  Globe,
  Code2,
  Briefcase,
  Trash2,
  X,
  BookMarked,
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
import { DSA_TOPICS } from '../data/seed';
import type {
  DsaDifficulty,
  DsaProblem,
  JobApplication,
  JobStatus,
  SkillLevel,
  TechnicalSkill,
} from '../types';
import {
  SectionHeader,
  Modal,
  StatusPill,
  EmptyState,
  Reveal,
} from '../components/ui/Primitives';
import { cn, createId, formatShortDate, getTodayISO, safeExternalUrl } from '../lib/utils';

type CareerTab = 'skills' | 'dsa' | 'jobs';

const JOB_STATUSES: JobStatus[] = [
  'Wishlist',
  'Applied',
  'Screening',
  'Interview',
  'Offer',
  'Rejected',
];

const JOB_TONE: Record<JobStatus, 'neutral' | 'brass' | 'olive' | 'espresso' | 'terracotta'> = {
  Wishlist: 'neutral',
  Applied: 'espresso',
  Screening: 'brass',
  Interview: 'brass',
  Offer: 'olive',
  Rejected: 'terracotta',
};

export const CareerPage: React.FC = () => {
  const { state, updateState, notify, triggerCelebration } = useMihuos();
  const todayISO = getTodayISO();
  const [tab, setTab] = useState<CareerTab>('skills');

  // Skills state
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [newResource, setNewResource] = useState({ title: '', url: '' });
  const [newSkillTask, setNewSkillTask] = useState('');
  const [newSkillMilestone, setNewSkillMilestone] = useState('');

  // DSA state
  const [dsaModalOpen, setDsaModalOpen] = useState(false);
  const [dsaFilterDiff, setDsaFilterDiff] = useState<'All' | DsaDifficulty>('All');
  const [dsaFilterStatus, setDsaFilterStatus] = useState<'All' | 'Solved' | 'Pending'>('All');
  const [editingDsa, setEditingDsa] = useState<DsaProblem | null>(null);
  const [dsaForm, setDsaForm] = useState({
    title: '',
    topic: DSA_TOPICS[0],
    difficulty: 'Medium' as DsaDifficulty,
    url: '',
    solved: false,
    revisionDate: '',
    mistakeNotes: '',
  });

  // Jobs state
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobApplication | null>(null);
  const [jobFilterScope, setJobFilterScope] = useState<'All' | 'India' | 'International'>('All');
  const [jobForm, setJobForm] = useState({
    company: '',
    position: 'Software Engineer (Backend)',
    location: '',
    country: 'India',
    isInternational: false,
    salaryRange: '',
    appliedDate: todayISO,
    status: 'Wishlist' as JobStatus,
    followUpDate: '',
    notes: '',
  });
  const [newRound, setNewRound] = useState({ name: '', date: todayISO });
  const [newIntlCheck, setNewIntlCheck] = useState<Record<string, string>>({});

  const selectedSkill = state.skills.find((s) => s.id === selectedSkillId) ?? null;

  const patchSkill = (id: string, patch: Partial<TechnicalSkill>) => {
    updateState((prev) => ({
      ...prev,
      skills: prev.skills.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  // DSA analytics
  const dsaStats = useMemo(() => {
    const solved = state.dsaProblems.filter((p) => p.solved);
    return {
      total: state.dsaProblems.length,
      solved: solved.length,
      easy: solved.filter((p) => p.difficulty === 'Easy').length,
      medium: solved.filter((p) => p.difficulty === 'Medium').length,
      hard: solved.filter((p) => p.difficulty === 'Hard').length,
    };
  }, [state.dsaProblems]);

  const dsaTopicData = useMemo(() => {
    const map = new Map<string, number>();
    state.dsaProblems.forEach((p) => {
      if (p.solved) map.set(p.topic, (map.get(p.topic) || 0) + 1);
    });
    return Array.from(map.entries()).map(([topic, solved]) => ({
      topic: topic.length > 14 ? topic.slice(0, 12) + '…' : topic,
      solved,
    }));
  }, [state.dsaProblems]);

  const filteredDsa = state.dsaProblems.filter((p) => {
    if (dsaFilterDiff !== 'All' && p.difficulty !== dsaFilterDiff) return false;
    if (dsaFilterStatus === 'Solved' && !p.solved) return false;
    if (dsaFilterStatus === 'Pending' && p.solved) return false;
    return true;
  });

  const openDsaModal = (problem?: DsaProblem) => {
    if (problem) {
      setEditingDsa(problem);
      setDsaForm({
        title: problem.title,
        topic: problem.topic,
        difficulty: problem.difficulty,
        url: problem.url,
        solved: problem.solved,
        revisionDate: problem.revisionDate || '',
        mistakeNotes: problem.mistakeNotes,
      });
    } else {
      setEditingDsa(null);
      setDsaForm({
        title: '',
        topic: DSA_TOPICS[0],
        difficulty: 'Medium',
        url: '',
        solved: false,
        revisionDate: '',
        mistakeNotes: '',
      });
    }
    setDsaModalOpen(true);
  };

  const handleSaveDsa = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dsaForm.title.trim()) return;
    if (editingDsa) {
      updateState((prev) => ({
        ...prev,
        dsaProblems: prev.dsaProblems.map((p) =>
          p.id === editingDsa.id
            ? {
                ...p,
                ...dsaForm,
                title: dsaForm.title.trim(),
                dateSolved: dsaForm.solved ? p.dateSolved || todayISO : undefined,
              }
            : p
        ),
      }));
      notify('DSA problem updated.', 'success');
    } else {
      const created: DsaProblem = {
        id: createId('dsa'),
        title: dsaForm.title.trim(),
        topic: dsaForm.topic,
        difficulty: dsaForm.difficulty,
        url: dsaForm.url.trim(),
        solved: dsaForm.solved,
        dateSolved: dsaForm.solved ? todayISO : undefined,
        revisionDate: dsaForm.revisionDate || undefined,
        mistakeNotes: dsaForm.mistakeNotes.trim(),
      };
      updateState((prev) => ({
        ...prev,
        dsaProblems: [created, ...prev.dsaProblems],
      }));
      notify('DSA problem added.', 'success');
    }
    setDsaModalOpen(false);
  };

  const openJobModal = (job?: JobApplication) => {
    if (job) {
      setEditingJob(job);
      setJobForm({
        company: job.company,
        position: job.position,
        location: job.location,
        country: job.country,
        isInternational: job.isInternational,
        salaryRange: job.salaryRange,
        appliedDate: job.appliedDate,
        status: job.status,
        followUpDate: job.followUpDate || '',
        notes: job.notes,
      });
    } else {
      setEditingJob(null);
      setJobForm({
        company: '',
        position: 'Software Engineer (Backend)',
        location: '',
        country: 'India',
        isInternational: false,
        salaryRange: '',
        appliedDate: todayISO,
        status: 'Wishlist',
        followUpDate: '',
        notes: '',
      });
    }
    setJobModalOpen(true);
  };

  const handleSaveJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobForm.company.trim()) return;
    if (editingJob) {
      updateState((prev) => ({
        ...prev,
        jobApplications: prev.jobApplications.map((j) =>
          j.id === editingJob.id
            ? { ...j, ...jobForm, company: jobForm.company.trim() }
            : j
        ),
      }));
      if (jobForm.status === 'Offer' && editingJob.status !== 'Offer') {
        triggerCelebration();
      }
      notify('Application updated.', 'success');
    } else {
      const created: JobApplication = {
        id: createId('job'),
        ...jobForm,
        company: jobForm.company.trim(),
        rounds: [],
      };
      updateState((prev) => ({
        ...prev,
        jobApplications: [created, ...prev.jobApplications],
      }));
      if (jobForm.status === 'Offer') triggerCelebration();
      notify('Application saved.', 'success');
    }
    setJobModalOpen(false);
  };

  const filteredJobs = state.jobApplications.filter((j) => {
    if (jobFilterScope === 'India') return !j.isInternational;
    if (jobFilterScope === 'International') return j.isInternational;
    return true;
  });

  const avgSkillProgress = state.skills.length
    ? Math.round(state.skills.reduce((s, sk) => s + sk.progress, 0) / state.skills.length)
    : 0;

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Engineering Trajectory · ₹60 LPA+"
        title="Career Development Center"
        subtitle="Track backend mastery, algorithmic rigor, domestic applications, and international opportunities in Germany and Japan."
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b divider-hairline pb-4">
        {(
          [
            { id: 'skills', label: 'Technical Skills', icon: Code2, count: state.skills.length },
            { id: 'dsa', label: 'DSA Tracker', icon: BookMarked, count: dsaStats.solved },
            { id: 'jobs', label: 'Applications & Global', icon: Briefcase, count: state.jobApplications.length },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-[0.14em] rounded-[2px] border transition-colors',
                active
                  ? 'bg-espresso text-ivory border-espresso'
                  : 'bg-transparent text-warm-grey border-hairline hover:border-border-strong hover:text-charcoal'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
              <span className={cn('font-mono text-[10px]', active ? 'text-ivory/80' : 'text-subtle')}>
                {t.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ---------------- SKILLS TAB ---------------- */}
      {tab === 'skills' && (
        <Reveal>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-warm-grey">
            <span>
              Average readiness across {state.skills.length} skills:{' '}
              <strong className="text-charcoal font-mono">{avgSkillProgress}%</strong>
            </span>
            <span className="text-subtle">Select any skill to log notes, resources & tasks.</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {state.skills.map((skill) => (
              <button
                key={skill.id}
                type="button"
                onClick={() => setSelectedSkillId(skill.id)}
                className="editorial-card editorial-card-hover p-5 text-left flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-subtle">
                        {skill.group}
                      </p>
                      <h3 className="font-serif text-2xl font-medium text-charcoal mt-0.5">
                        {skill.name}
                      </h3>
                    </div>
                    <StatusPill
                      tone={
                        skill.level === 'Advanced'
                          ? 'olive'
                          : skill.level === 'Intermediate'
                          ? 'brass'
                          : 'neutral'
                      }
                    >
                      {skill.level}
                    </StatusPill>
                  </div>
                  <p className="text-xs text-warm-grey mt-2 line-clamp-2">{skill.notes}</p>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className="text-subtle">
                      {skill.lastStudied
                        ? `Studied ${formatShortDate(skill.lastStudied)}`
                        : 'Not logged yet'}
                    </span>
                    <span className="font-mono text-charcoal tabular-nums">{skill.progress}%</span>
                  </div>
                  <div className="h-[3px] bg-cream rounded-full overflow-hidden">
                    <div
                      className="h-full bg-olive transition-all duration-500"
                      style={{ width: `${skill.progress}%` }}
                    />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </Reveal>
      )}

      {/* ---------------- DSA TAB ---------------- */}
      {tab === 'dsa' && (
        <Reveal className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Solved', value: dsaStats.solved, sub: `${dsaStats.total} tracked` },
              { label: 'Easy', value: dsaStats.easy, sub: 'Fundamentals' },
              { label: 'Medium', value: dsaStats.medium, sub: 'Interview Core' },
              { label: 'Hard', value: dsaStats.hard, sub: 'Top-tier Edge' },
            ].map((s) => (
              <div key={s.label} className="editorial-card p-5">
                <p className="eyebrow mb-2">{s.label}</p>
                <p className="font-serif text-4xl font-medium text-charcoal tabular-nums leading-none">
                  {s.value}
                </p>
                <p className="text-xs text-subtle mt-1.5">{s.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 editorial-card p-6">
              <p className="eyebrow mb-1">Coverage</p>
              <h3 className="font-serif text-2xl font-medium text-charcoal mb-4">
                Solved by Topic
              </h3>
              {dsaTopicData.length === 0 ? (
                <p className="text-sm text-subtle italic py-10 text-center">
                  Mark problems as solved to chart your topic coverage.
                </p>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dsaTopicData} layout="vertical" margin={{ left: 10, right: 16 }}>
                      <CartesianGrid strokeDasharray="2 4" stroke="var(--border-hairline)" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                      <YAxis type="category" dataKey="topic" width={92} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-strong)',
                          borderRadius: '2px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="solved" fill="var(--accent-espresso)" radius={[0, 2, 2, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="lg:col-span-7 editorial-card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['All', 'Easy', 'Medium', 'Hard'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDsaFilterDiff(d)}
                      className={cn(
                        'px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] rounded-[2px] border',
                        dsaFilterDiff === d
                          ? 'bg-espresso text-ivory border-espresso'
                          : 'border-hairline text-warm-grey'
                      )}
                    >
                      {d}
                    </button>
                  ))}
                  <select
                    value={dsaFilterStatus}
                    onChange={(e) => setDsaFilterStatus(e.target.value as 'All' | 'Solved' | 'Pending')}
                    className="field-input py-1 px-2 text-xs w-28"
                  >
                    <option value="All">All Status</option>
                    <option value="Solved">Solved</option>
                    <option value="Pending">Pending</option>
                  </select>
                </div>
                <button type="button" onClick={() => openDsaModal()} className="btn-primary py-2">
                  <Plus className="w-3.5 h-3.5" />
                  Add Problem
                </button>
              </div>

              {filteredDsa.length === 0 ? (
                <EmptyState
                  icon={<BookMarked className="w-5 h-5" />}
                  title="No DSA problems logged"
                  description="Record solved problems, revision dates, and mistake notebook reflections for lasting retention."
                  action={
                    <button type="button" onClick={() => openDsaModal()} className="btn-secondary">
                      Log First Problem
                    </button>
                  }
                  className="py-8"
                />
              ) : (
                <div className="divide-y divider-hairline max-h-[420px] overflow-y-auto">
                  {filteredDsa.map((p) => {
                    const link = safeExternalUrl(p.url);
                    return (
                      <div key={p.id} className="py-3.5 flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            updateState((prev) => ({
                              ...prev,
                              dsaProblems: prev.dsaProblems.map((item) =>
                                item.id === p.id
                                  ? {
                                      ...item,
                                      solved: !item.solved,
                                      dateSolved: !item.solved ? todayISO : undefined,
                                    }
                                  : item
                              ),
                            }))
                          }
                          className={cn(
                            'mt-0.5 w-5 h-5 rounded-[2px] border flex items-center justify-center shrink-0',
                            p.solved ? 'bg-olive border-olive text-white' : 'border-border-strong'
                          )}
                          aria-label={`Toggle solved status for ${p.title}`}
                        >
                          {p.solved && <Check className="w-3 h-3" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openDsaModal(p)}
                              className={cn(
                                'text-sm font-medium text-left hover:underline',
                                p.solved ? 'text-warm-grey line-through' : 'text-charcoal'
                              )}
                            >
                              {p.title}
                            </button>
                            <StatusPill
                              tone={
                                p.difficulty === 'Hard'
                                  ? 'terracotta'
                                  : p.difficulty === 'Medium'
                                  ? 'brass'
                                  : 'olive'
                              }
                              className="py-0 px-1.5 text-[9px]"
                            >
                              {p.difficulty}
                            </StatusPill>
                            <span className="text-[10px] text-subtle">{p.topic}</span>
                          </div>
                          {p.mistakeNotes && (
                            <p className="text-xs text-warm-grey mt-1">
                              Mistake note: {p.mistakeNotes}
                            </p>
                          )}
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-[10px] font-mono text-subtle">
                            {p.revisionDate && <span>Revise: {formatShortDate(p.revisionDate)}</span>}
                            {link && (
                              <a
                                href={link}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-espresso hover:underline"
                              >
                                Problem Link <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateState((prev) => ({
                              ...prev,
                              dsaProblems: prev.dsaProblems.filter((x) => x.id !== p.id),
                            }))
                          }
                          aria-label="Delete problem"
                          className="text-subtle hover:text-terracotta p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </Reveal>
      )}

      {/* ---------------- JOBS & INTERNATIONAL TAB ---------------- */}
      {tab === 'jobs' && (
        <Reveal className="space-y-8">
          {/* International Markets Spotlight */}
          <div>
            <div className="flex items-baseline justify-between mb-4">
              <div>
                <p className="eyebrow mb-1">Global Mobility</p>
                <h2 className="font-serif text-3xl font-medium text-charcoal">
                  International Opportunities
                </h2>
              </div>
              <Globe className="w-5 h-5 text-olive" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {state.internationalMarkets.map((mkt) => (
                <div key={mkt.id} className="editorial-card p-5 flex flex-col justify-between gap-4">
                  <div>
                    <p className="eyebrow mb-1">{mkt.country}</p>
                    <h3 className="font-serif text-2xl font-medium text-charcoal">
                      {mkt.targetRoles}
                    </h3>
                    <p className="text-xs text-warm-grey mt-2">
                      <strong>Visa path:</strong> {mkt.visaPath}
                    </p>
                    <p className="text-xs text-warm-grey mt-1">
                      <strong>Language:</strong> {mkt.languageGoal}
                    </p>
                    <p className="text-xs text-subtle mt-2">{mkt.notes}</p>
                  </div>

                  <div className="pt-3 border-t divider-hairline space-y-2">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-subtle">
                      Preparation Checklist
                    </p>
                    {mkt.checklist.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            internationalMarkets: prev.internationalMarkets.map((m) =>
                              m.id === mkt.id
                                ? {
                                    ...m,
                                    checklist: m.checklist.map((c) =>
                                      c.id === item.id ? { ...c, completed: !c.completed } : c
                                    ),
                                  }
                                : m
                            ),
                          }))
                        }
                        className="w-full flex items-start gap-2.5 text-left text-xs"
                      >
                        <span
                          className={cn(
                            'mt-0.5 w-3.5 h-3.5 rounded-[2px] border flex items-center justify-center shrink-0',
                            item.completed ? 'bg-olive border-olive text-white' : 'border-border-strong'
                          )}
                        >
                          {item.completed && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span className={item.completed ? 'line-through text-subtle' : 'text-charcoal'}>
                          {item.title}
                        </span>
                      </button>
                    ))}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const text = (newIntlCheck[mkt.id] || '').trim();
                        if (!text) return;
                        updateState((prev) => ({
                          ...prev,
                          internationalMarkets: prev.internationalMarkets.map((m) =>
                            m.id === mkt.id
                              ? {
                                  ...m,
                                  checklist: [
                                    ...m.checklist,
                                    { id: createId('chk'), title: text, completed: false },
                                  ],
                                }
                              : m
                          ),
                        }));
                        setNewIntlCheck((c) => ({ ...c, [mkt.id]: '' }));
                      }}
                      className="flex gap-1.5 pt-2"
                    >
                      <input
                        type="text"
                        value={newIntlCheck[mkt.id] || ''}
                        onChange={(e) =>
                          setNewIntlCheck((c) => ({ ...c, [mkt.id]: e.target.value }))
                        }
                        placeholder="Add step..."
                        className="field-input py-1.5 text-xs flex-1"
                      />
                      <button type="submit" className="btn-secondary py-1.5 px-2.5 text-[10px]">
                        Add
                      </button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Job Application Pipeline */}
          <div className="editorial-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <p className="eyebrow mb-1">Pipeline</p>
                <h3 className="font-serif text-2xl font-medium text-charcoal">
                  Job Applications
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['All', 'India', 'International'] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setJobFilterScope(sc)}
                    className={cn(
                      'px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] rounded-[2px] border',
                      jobFilterScope === sc
                        ? 'bg-espresso text-ivory border-espresso'
                        : 'border-hairline text-warm-grey'
                    )}
                  >
                    {sc}
                  </button>
                ))}
                <button type="button" onClick={() => openJobModal()} className="btn-primary py-2">
                  <Plus className="w-3.5 h-3.5" />
                  Add Application
                </button>
              </div>
            </div>

            {filteredJobs.length === 0 ? (
              <EmptyState
                icon={<Briefcase className="w-5 h-5" />}
                title="No applications tracked yet"
                description="Track companies, salary bands, interview rounds, and follow-up dates across India, Germany, Japan, and remote roles."
                action={
                  <button type="button" onClick={() => openJobModal()} className="btn-secondary">
                    Add First Company
                  </button>
                }
              />
            ) : (
              <div className="space-y-3">
                {filteredJobs.map((job) => (
                  <div
                    key={job.id}
                    className="p-4 border border-hairline bg-elevated rounded-[2px] flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openJobModal(job)}
                          className="font-serif text-2xl font-medium text-charcoal hover:underline text-left"
                        >
                          {job.company}
                        </button>
                        <StatusPill tone={JOB_TONE[job.status]}>{job.status}</StatusPill>
                        {job.isInternational && (
                          <StatusPill tone="olive" className="text-[9px]">
                            <Globe className="w-2.5 h-2.5 mr-1" />
                            {job.country}
                          </StatusPill>
                        )}
                      </div>
                      <p className="text-sm text-charcoal">
                        {job.position}
                        {job.location ? ` · ${job.location}` : ''}
                      </p>
                      <div className="flex flex-wrap gap-4 text-[11px] font-mono text-subtle">
                        {job.salaryRange && <span>{job.salaryRange}</span>}
                        <span>Applied {formatShortDate(job.appliedDate)}</span>
                        {job.followUpDate && (
                          <span className="text-brass">
                            Follow-up {formatShortDate(job.followUpDate)}
                          </span>
                        )}
                        {job.rounds.length > 0 && <span>{job.rounds.length} rounds</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={job.status}
                        onChange={(e) => {
                          const next = e.target.value as JobStatus;
                          updateState((prev) => ({
                            ...prev,
                            jobApplications: prev.jobApplications.map((x) =>
                              x.id === job.id ? { ...x, status: next } : x
                            ),
                          }));
                          if (next === 'Offer') triggerCelebration();
                        }}
                        className="field-input py-1.5 text-xs w-32"
                        aria-label={`Status for ${job.company}`}
                      >
                        {JOB_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => openJobModal(job)}
                        className="btn-secondary py-1.5 px-3 text-[10px]"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            jobApplications: prev.jobApplications.filter((x) => x.id !== job.id),
                          }))
                        }
                        aria-label="Delete application"
                        className="text-subtle hover:text-terracotta p-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Reveal>
      )}

      {/* Skill Detail Modal */}
      <Modal
        open={Boolean(selectedSkill)}
        onClose={() => setSelectedSkillId(null)}
        eyebrow={selectedSkill?.group}
        title={selectedSkill?.name ?? ''}
        maxWidthClass="max-w-2xl"
      >
        {selectedSkill && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="field-label">Proficiency Level</label>
                <select
                  value={selectedSkill.level}
                  onChange={(e) =>
                    patchSkill(selectedSkill.id, { level: e.target.value as SkillLevel })
                  }
                  className="field-input"
                >
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </div>
              <div>
                <label className="field-label">Last Studied Date</label>
                <input
                  type="date"
                  value={selectedSkill.lastStudied || ''}
                  onChange={(e) => patchSkill(selectedSkill.id, { lastStudied: e.target.value })}
                  className="field-input"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1.5">
                <label className="field-label mb-0">Progress</label>
                <span className="font-mono text-xs text-charcoal">{selectedSkill.progress}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={selectedSkill.progress}
                onChange={(e) => patchSkill(selectedSkill.id, { progress: Number(e.target.value) })}
                className="w-full accent-olive"
              />
            </div>

            <div>
              <label className="field-label">Learning Notes</label>
              <textarea
                rows={3}
                value={selectedSkill.notes}
                onChange={(e) => patchSkill(selectedSkill.id, { notes: e.target.value })}
                className="field-input resize-none"
              />
            </div>

            {/* Resources */}
            <div className="pt-3 border-t divider-hairline">
              <p className="field-label">Resources</p>
              <div className="space-y-1.5 mb-2.5">
                {selectedSkill.resources.map((r) => (
                  <div key={r.id} className="flex items-center justify-between text-xs p-2 bg-elevated border border-hairline rounded-[2px]">
                    <a
                      href={safeExternalUrl(r.url) || '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="text-espresso hover:underline inline-flex items-center gap-1.5"
                    >
                      {r.title} <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        patchSkill(selectedSkill.id, {
                          resources: selectedSkill.resources.filter((x) => x.id !== r.id),
                        })
                      }
                      className="text-subtle hover:text-terracotta"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newResource.title}
                  onChange={(e) => setNewResource((r) => ({ ...r, title: e.target.value }))}
                  placeholder="Resource title"
                  className="field-input text-xs flex-1"
                />
                <input
                  type="text"
                  value={newResource.url}
                  onChange={(e) => setNewResource((r) => ({ ...r, url: e.target.value }))}
                  placeholder="https://..."
                  className="field-input text-xs flex-1"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newResource.title.trim()) return;
                    patchSkill(selectedSkill.id, {
                      resources: [
                        ...selectedSkill.resources,
                        { id: createId('res'), title: newResource.title.trim(), url: newResource.url.trim() },
                      ],
                    });
                    setNewResource({ title: '', url: '' });
                  }}
                  className="btn-secondary text-[10px]"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Practice Tasks */}
            <div className="pt-3 border-t divider-hairline">
              <p className="field-label">Practice Tasks</p>
              <div className="space-y-1.5 mb-2.5">
                {selectedSkill.practiceTasks.map((t) => (
                  <div key={t.id} className="flex items-center gap-2.5 text-xs p-2 bg-elevated border border-hairline rounded-[2px]">
                    <button
                      type="button"
                      onClick={() =>
                        patchSkill(selectedSkill.id, {
                          practiceTasks: selectedSkill.practiceTasks.map((x) =>
                            x.id === t.id ? { ...x, completed: !x.completed } : x
                          ),
                        })
                      }
                      className={cn(
                        'w-4 h-4 rounded-[2px] border flex items-center justify-center',
                        t.completed ? 'bg-olive border-olive text-white' : 'border-border-strong'
                      )}
                    >
                      {t.completed && <Check className="w-2.5 h-2.5" />}
                    </button>
                    <span className={cn('flex-1', t.completed && 'line-through text-subtle')}>
                      {t.title}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        patchSkill(selectedSkill.id, {
                          practiceTasks: selectedSkill.practiceTasks.filter((x) => x.id !== t.id),
                        })
                      }
                      className="text-subtle hover:text-terracotta"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSkillTask}
                  onChange={(e) => setNewSkillTask(e.target.value)}
                  placeholder="Add practice task..."
                  className="field-input text-xs flex-1"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newSkillTask.trim()) return;
                    patchSkill(selectedSkill.id, {
                      practiceTasks: [
                        ...selectedSkill.practiceTasks,
                        { id: createId('st'), title: newSkillTask.trim(), completed: false },
                      ],
                    });
                    setNewSkillTask('');
                  }}
                  className="btn-secondary text-[10px]"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Milestones */}
            <div className="pt-3 border-t divider-hairline">
              <p className="field-label">Completion Milestones</p>
              <div className="space-y-1.5 mb-2.5">
                {selectedSkill.milestones.map((m) => (
                  <div key={m.id} className="flex items-center gap-2.5 text-xs p-2 bg-elevated border border-hairline rounded-[2px]">
                    <button
                      type="button"
                      onClick={() =>
                        patchSkill(selectedSkill.id, {
                          milestones: selectedSkill.milestones.map((x) =>
                            x.id === m.id ? { ...x, completed: !x.completed } : x
                          ),
                        })
                      }
                      className={cn(
                        'w-4 h-4 rounded-[2px] border flex items-center justify-center',
                        m.completed ? 'bg-olive border-olive text-white' : 'border-border-strong'
                      )}
                    >
                      {m.completed && <Check className="w-2.5 h-2.5" />}
                    </button>
                    <span className={cn('flex-1', m.completed && 'line-through text-subtle')}>
                      {m.title}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        patchSkill(selectedSkill.id, {
                          milestones: selectedSkill.milestones.filter((x) => x.id !== m.id),
                        })
                      }
                      className="text-subtle hover:text-terracotta"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSkillMilestone}
                  onChange={(e) => setNewSkillMilestone(e.target.value)}
                  placeholder="Add milestone..."
                  className="field-input text-xs flex-1"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newSkillMilestone.trim()) return;
                    patchSkill(selectedSkill.id, {
                      milestones: [
                        ...selectedSkill.milestones,
                        { id: createId('sm'), title: newSkillMilestone.trim(), completed: false },
                      ],
                    });
                    setNewSkillMilestone('');
                  }}
                  className="btn-secondary text-[10px]"
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* DSA Modal */}
      <Modal
        open={dsaModalOpen}
        onClose={() => setDsaModalOpen(false)}
        eyebrow="DSA Notebook"
        title={editingDsa ? 'Edit Problem' : 'Add DSA Problem'}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveDsa} className="space-y-4">
          <div>
            <label className="field-label">Problem Title</label>
            <input
              type="text"
              required
              value={dsaForm.title}
              onChange={(e) => setDsaForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Longest Substring Without Repeating Characters"
              className="field-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Topic</label>
              <select
                value={dsaForm.topic}
                onChange={(e) => setDsaForm((f) => ({ ...f, topic: e.target.value }))}
                className="field-input"
              >
                {DSA_TOPICS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Difficulty</label>
              <select
                value={dsaForm.difficulty}
                onChange={(e) => setDsaForm((f) => ({ ...f, difficulty: e.target.value as DsaDifficulty }))}
                className="field-input"
              >
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">LeetCode / URL</label>
              <input
                type="text"
                value={dsaForm.url}
                onChange={(e) => setDsaForm((f) => ({ ...f, url: e.target.value }))}
                placeholder="https://leetcode.com/problems/..."
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Revision Date</label>
              <input
                type="date"
                value={dsaForm.revisionDate}
                onChange={(e) => setDsaForm((f) => ({ ...f, revisionDate: e.target.value }))}
                className="field-input"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm text-charcoal cursor-pointer">
            <input
              type="checkbox"
              checked={dsaForm.solved}
              onChange={(e) => setDsaForm((f) => ({ ...f, solved: e.target.checked }))}
              className="accent-olive"
            />
            Solved
          </label>
          <div>
            <label className="field-label">Mistake Notebook & Pattern Insight</label>
            <textarea
              rows={3}
              value={dsaForm.mistakeNotes}
              onChange={(e) => setDsaForm((f) => ({ ...f, mistakeNotes: e.target.value }))}
              placeholder="Edge cases missed, optimal time/space intuition..."
              className="field-input resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setDsaModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingDsa ? 'Save Changes' : 'Add Problem'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Job Application Modal */}
      <Modal
        open={jobModalOpen}
        onClose={() => setJobModalOpen(false)}
        eyebrow="Opportunity Tracker"
        title={editingJob ? editingJob.company : 'Add Job Application'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveJob} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="field-label">Company Name</label>
              <input
                type="text"
                required
                value={jobForm.company}
                onChange={(e) => setJobForm((f) => ({ ...f, company: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Position</label>
              <input
                type="text"
                required
                value={jobForm.position}
                onChange={(e) => setJobForm((f) => ({ ...f, position: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Location</label>
              <input
                type="text"
                value={jobForm.location}
                onChange={(e) => setJobForm((f) => ({ ...f, location: e.target.value }))}
                placeholder="Bengaluru / Berlin / Tokyo"
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Country</label>
              <input
                type="text"
                value={jobForm.country}
                onChange={(e) => setJobForm((f) => ({ ...f, country: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Salary Range</label>
              <input
                type="text"
                value={jobForm.salaryRange}
                onChange={(e) => setJobForm((f) => ({ ...f, salaryRange: e.target.value }))}
                placeholder="e.g. ₹60–75 LPA or €85k"
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Status</label>
              <select
                value={jobForm.status}
                onChange={(e) => setJobForm((f) => ({ ...f, status: e.target.value as JobStatus }))}
                className="field-input"
              >
                {JOB_STATUSES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Application Date</label>
              <input
                type="date"
                value={jobForm.appliedDate}
                onChange={(e) => setJobForm((f) => ({ ...f, appliedDate: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Follow-up Reminder</label>
              <input
                type="date"
                value={jobForm.followUpDate}
                onChange={(e) => setJobForm((f) => ({ ...f, followUpDate: e.target.value }))}
                className="field-input"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-charcoal cursor-pointer">
            <input
              type="checkbox"
              checked={jobForm.isInternational}
              onChange={(e) => setJobForm((f) => ({ ...f, isInternational: e.target.checked }))}
              className="accent-olive"
            />
            International Opportunity
          </label>

          <div>
            <label className="field-label">Notes</label>
            <textarea
              rows={2}
              value={jobForm.notes}
              onChange={(e) => setJobForm((f) => ({ ...f, notes: e.target.value }))}
              className="field-input resize-none"
            />
          </div>

          {editingJob && (
            <div className="pt-3 border-t divider-hairline space-y-2">
              <p className="field-label">Interview Rounds</p>
              {editingJob.rounds.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 p-2 bg-elevated border border-hairline rounded-[2px] text-xs"
                >
                  <div>
                    <p className="font-medium text-charcoal">{r.name}</p>
                    <p className="text-[10px] font-mono text-subtle">{formatShortDate(r.date)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={r.outcome}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          jobApplications: prev.jobApplications.map((j) =>
                            j.id === editingJob.id
                              ? {
                                  ...j,
                                  rounds: j.rounds.map((x) =>
                                    x.id === r.id
                                      ? {
                                          ...x,
                                          outcome: e.target.value as 'Pending' | 'Passed' | 'Rejected',
                                        }
                                      : x
                                  ),
                                }
                              : j
                          ),
                        }))
                      }
                      className="field-input py-1 px-2 text-[11px] w-24"
                    >
                      <option>Pending</option>
                      <option>Passed</option>
                      <option>Rejected</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          jobApplications: prev.jobApplications.map((j) =>
                            j.id === editingJob.id
                              ? { ...j, rounds: j.rounds.filter((x) => x.id !== r.id) }
                              : j
                          ),
                        }))
                      }
                      className="text-subtle hover:text-terracotta"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newRound.name}
                  onChange={(e) => setNewRound((r) => ({ ...r, name: e.target.value }))}
                  placeholder="Round name (e.g. System Design)"
                  className="field-input text-xs flex-1"
                />
                <input
                  type="date"
                  value={newRound.date}
                  onChange={(e) => setNewRound((r) => ({ ...r, date: e.target.value }))}
                  className="field-input text-xs w-36"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newRound.name.trim()) return;
                    const createdRound = {
                      id: createId('rnd'),
                      name: newRound.name.trim(),
                      date: newRound.date,
                      outcome: 'Pending' as const,
                    };
                    updateState((prev) => ({
                      ...prev,
                      jobApplications: prev.jobApplications.map((j) =>
                        j.id === editingJob.id ? { ...j, rounds: [...j.rounds, createdRound] } : j
                      ),
                    }));
                    setEditingJob((curr) =>
                      curr ? { ...curr, rounds: [...curr.rounds, createdRound] } : curr
                    );
                    setNewRound({ name: '', date: todayISO });
                  }}
                  className="btn-secondary text-[10px]"
                >
                  Add
                </button>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setJobModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Application
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
