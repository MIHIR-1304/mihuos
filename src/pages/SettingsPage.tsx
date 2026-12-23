import React, { useRef, useState } from 'react';
import {
  Download,
  Upload,
  RotateCcw,
  Trash2,
  ShieldCheck,
  Database,
  Save,
  CloudOff,
} from 'lucide-react';
import { useMihuos } from '../store/useMihuosStore';
import type { DashboardWidgetConfig, ThemeId } from '../types';
import { getSupabaseSyncStatus } from '../lib/supabaseAdapter';
import {
  SectionHeader,
  ConfirmDialog,
  StatusPill,
} from '../components/ui/Primitives';
import { cn, downloadTextFile, formatShortDate, getTodayISO } from '../lib/utils';

export const SettingsPage: React.FC = () => {
  const {
    state,
    updateState,
    notify,
    resetToDefaults,
    clearAllRecords,
    importState,
    createBackupSnapshot,
    restoreBackupSnapshot,
    hasBackup,
    backupTimestamp,
  } = useMihuos();

  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const profile = state.settings.profile;
  const widgets = state.settings.widgets;
  const notifications = state.settings.notifications;
  const supabase = state.settings.supabase;
  const syncStatus = getSupabaseSyncStatus(supabase);

  const themes: Array<{ id: ThemeId; name: string; desc: string; swatch: string[] }> = [
    {
      id: 'ivory',
      name: 'Warm Ivory',
      desc: 'Default quiet-luxury editorial parchment.',
      swatch: ['#F6F2EA', '#EAE3D7', '#45382F', '#6F6E57'],
    },
    {
      id: 'parchment',
      name: 'Classic Parchment',
      desc: 'Crisper contrast with deeper ink tones.',
      swatch: ['#EFE9DD', '#E2D9C9', '#332820', '#565642'],
    },
    {
      id: 'espresso',
      name: 'Evening Espresso',
      desc: 'Warm charcoal & ivory low-light study mode.',
      swatch: ['#1B1917', '#25221F', '#D9C9B3', '#9D9B7E'],
    },
  ];

  const handleExportFull = () => {
    downloadTextFile(
      `mihuos-backup-${getTodayISO()}.json`,
      JSON.stringify(state, null, 2),
      'application/json'
    );
    notify('Full MIHUOS JSON backup exported.', 'success');
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = importState(String(reader.result));
      if (!res.ok) notify(res.error || 'Import failed.', 'warning');
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <SectionHeader
        eyebrow="System Preferences"
        title="Settings & Data Management"
        subtitle="Personalize your environment, customize dashboard sections, back up your archive, and inspect persistence architecture."
      />

      {/* Profile */}
      <section className="editorial-card p-6 sm:p-7 space-y-5">
        <div>
          <p className="eyebrow mb-1">Identity</p>
          <h2 className="font-serif text-3xl font-medium text-charcoal">Personal Profile</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="field-label">Your Name</label>
            <input
              type="text"
              value={profile.name}
              onChange={(e) =>
                updateState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    profile: { ...prev.settings.profile, name: e.target.value },
                  },
                }))
              }
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Target Year</label>
            <input
              type="number"
              value={profile.targetYear}
              onChange={(e) =>
                updateState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    profile: {
                      ...prev.settings.profile,
                      targetYear: Number(e.target.value) || 2027,
                    },
                  },
                }))
              }
              className="field-input font-mono"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="field-label">Tagline</label>
            <input
              type="text"
              value={profile.tagline}
              onChange={(e) =>
                updateState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    profile: { ...prev.settings.profile, tagline: e.target.value },
                  },
                }))
              }
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Savings Target (₹)</label>
            <input
              type="number"
              min={1000}
              step={1000}
              value={profile.savingsGoal}
              onChange={(e) =>
                updateState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    profile: {
                      ...prev.settings.profile,
                      savingsGoal: Math.max(1000, Number(e.target.value) || 200000),
                    },
                  },
                }))
              }
              className="field-input font-mono"
            />
          </div>
          <div>
            <label className="field-label">Greeting Style</label>
            <select
              value={profile.greetingStyle}
              onChange={(e) =>
                updateState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    profile: {
                      ...prev.settings.profile,
                      greetingStyle: e.target.value as 'time' | 'classic',
                    },
                  },
                }))
              }
              className="field-input"
            >
              <option value="classic">Always “Good Morning, {profile.name}.”</option>
              <option value="time">Adaptive (Morning / Afternoon / Evening)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Theme Preferences */}
      <section className="editorial-card p-6 sm:p-7 space-y-5">
        <div>
          <p className="eyebrow mb-1">Aesthetics</p>
          <h2 className="font-serif text-3xl font-medium text-charcoal">Theme & Craft</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {themes.map((t) => {
            const active = state.settings.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, theme: t.id },
                  }))
                }
                className={cn(
                  'p-4 rounded-[2px] border text-left transition-all',
                  active
                    ? 'border-espresso ring-1 ring-espresso/25 bg-elevated'
                    : 'border-hairline hover:border-border-strong'
                )}
              >
                <div className="flex gap-1.5 mb-3">
                  {t.swatch.map((hex) => (
                    <span
                      key={hex}
                      className="w-6 h-6 rounded-[2px] border border-black/10"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <p className="font-serif text-xl font-medium text-charcoal">{t.name}</p>
                <p className="text-xs text-warm-grey mt-1">{t.desc}</p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {(
            [
              ['paperTexture', 'Subtle Paper Grain Texture'],
              ['reducedMotion', 'Prefer Reduced Motion'],
              ['focusSound', 'Gentle Chime on Completion'],
              ['habitCelebration', 'Subtle Milestone Celebration'],
              ['showLiveSeconds', 'Show Seconds on Dashboard Clock'],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between gap-3 p-3.5 border border-hairline bg-elevated rounded-[2px] cursor-pointer text-sm"
            >
              <span className="text-charcoal">{label}</span>
              <input
                type="checkbox"
                checked={notifications[key]}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      notifications: {
                        ...prev.settings.notifications,
                        [key]: e.target.checked,
                      },
                    },
                  }))
                }
                className="accent-olive w-4 h-4"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Dashboard Customization */}
      <section className="editorial-card p-6 sm:p-7 space-y-5">
        <div>
          <p className="eyebrow mb-1">Layout Control</p>
          <h2 className="font-serif text-3xl font-medium text-charcoal">
            Customizable Dashboard
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(
            [
              ['hero', 'Editorial Hero Banner'],
              ['kpiStrip', 'KPI Metrics Strip'],
              ['priorities', 'Today’s Priorities'],
              ['weeklyChart', 'Weekly Productivity Chart'],
              ['habitSnapshot', 'Quick Habit Check-in'],
              ['savingsSnapshot', 'Savings Progress Ring'],
              ['milestones', 'Upcoming Milestones'],
              ['quote', 'Daily Editorial Quote'],
            ] as Array<[keyof DashboardWidgetConfig, string]>
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between gap-3 p-3 border border-hairline bg-elevated rounded-[2px] cursor-pointer text-sm"
            >
              <span className="text-charcoal">{label}</span>
              <input
                type="checkbox"
                checked={widgets[key]}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      widgets: { ...prev.settings.widgets, [key]: e.target.checked },
                    },
                  }))
                }
                className="accent-olive w-4 h-4"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Data Backup & Privacy */}
      <section className="editorial-card p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow mb-1">Ownership & Privacy</p>
            <h2 className="font-serif text-3xl font-medium text-charcoal">
              Data Backup & Restore
            </h2>
          </div>
          <span className="text-[11px] font-mono text-subtle">
            Last saved {new Date(state.lastSavedAt).toLocaleTimeString('en-IN')}
          </span>
        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={handleExportFull} className="btn-primary">
            <Download className="w-3.5 h-3.5" />
            Export Full JSON
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="btn-secondary"
          >
            <Upload className="w-3.5 h-3.5" />
            Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportFile(f);
              e.target.value = '';
            }}
          />
          <button type="button" onClick={createBackupSnapshot} className="btn-secondary">
            <Save className="w-3.5 h-3.5" />
            Save Snapshot
          </button>
          {hasBackup && (
            <button type="button" onClick={restoreBackupSnapshot} className="btn-secondary">
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Snapshot ({backupTimestamp ? formatShortDate(backupTimestamp.slice(0, 10)) : ''})
            </button>
          )}
        </div>

        <div className="pt-4 border-t divider-hairline flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="btn-secondary border-terracotta/30 text-terracotta hover:bg-terracotta/10"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Personal Logs
          </button>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="btn-secondary border-terracotta/40 text-terracotta hover:bg-terracotta/10"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to Defaults
          </button>
        </div>

        <div className="p-4 bg-cream/50 border border-hairline rounded-[2px] flex items-start gap-3 text-xs text-warm-grey">
          <ShieldCheck className="w-4 h-4 text-olive shrink-0 mt-0.5" />
          <p>
            <strong>Privacy notice:</strong> Your journal entries, habits, financial logs, and
            uploaded photos never leave this browser. There are no trackers or third-party analytics
            scripts inside MIHUOS.
          </p>
        </div>
      </section>

      {/* Supabase Cloud Sync Readiness (Honest Status) */}
      <section className="editorial-card p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow mb-1">Future Architecture</p>
            <h2 className="font-serif text-3xl font-medium text-charcoal flex items-center gap-2.5">
              <Database className="w-6 h-6 text-olive" />
              Cloud Sync (Supabase Adapter)
            </h2>
          </div>
          <StatusPill tone="neutral">
            <CloudOff className="w-3 h-3 mr-1" />
            Local Only
          </StatusPill>
        </div>

        <p className="text-xs leading-relaxed text-warm-grey">{syncStatus.message}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div>
            <label className="field-label">Supabase Project URL (Optional)</label>
            <input
              type="text"
              value={supabase.url}
              onChange={(e) =>
                updateState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    supabase: { ...prev.settings.supabase, url: e.target.value },
                  },
                }))
              }
              placeholder="https://your-project.supabase.co"
              className="field-input font-mono text-xs"
            />
          </div>
          <div>
            <label className="field-label">Anon Public Key (Optional)</label>
            <input
              type="password"
              value={supabase.anonKey}
              onChange={(e) =>
                updateState((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    supabase: { ...prev.settings.supabase, anonKey: e.target.value },
                  },
                }))
              }
              placeholder="eyJhbGci..."
              className="field-input font-mono text-xs"
            />
          </div>
        </div>
        <p className="text-[11px] text-subtle">
          Note: Cloud synchronization is architecturally prepared via{' '}
          <code className="font-mono">src/lib/supabaseAdapter.ts</code> and is not active until
          real Supabase Auth and RLS policies are configured.
        </p>
      </section>

      <ConfirmDialog
        open={confirmClear}
        title="Clear Personal Logs?"
        message="This will remove your logged priorities, study sessions, DSA problems, job applications, workouts, measurements, transactions, journal entries, and habit check-ins while keeping your habit list, vision board, and project templates."
        confirmLabel="Clear Logs"
        onCancel={() => setConfirmClear(false)}
        onConfirm={clearAllRecords}
      />

      <ConfirmDialog
        open={confirmReset}
        title="Reset Entire Workspace?"
        message="This will restore MIHUOS to its initial default state. Export a JSON backup first if you want to keep your existing records."
        confirmLabel="Reset Everything"
        onCancel={() => setConfirmReset(false)}
        onConfirm={resetToDefaults}
      />
    </div>
  );
};
