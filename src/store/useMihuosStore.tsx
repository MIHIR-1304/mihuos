import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type { AppState, ModuleId } from '../types';
import { createInitialState } from '../data/seed';
import { playChime } from '../lib/sound';

const STORAGE_KEY = 'mihuos_state_v1';
const BACKUP_KEY = 'mihuos_backup_v1';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'neutral' | 'success' | 'warning';
}

interface MihuosContextValue {
  state: AppState;
  activeModule: ModuleId;
  setActiveModule: (module: ModuleId) => void;
  updateState: (updater: (prev: AppState) => AppState) => void;
  resetToDefaults: () => void;
  clearAllRecords: () => void;
  importState: (json: string) => { ok: boolean; error?: string };
  createBackupSnapshot: () => void;
  restoreBackupSnapshot: () => boolean;
  hasBackup: boolean;
  backupTimestamp: string | null;
  toast: ToastMessage | null;
  notify: (text: string, tone?: 'neutral' | 'success' | 'warning') => void;
  triggerCelebration: () => void;
  celebrationKey: number;
  storageError: string | null;
}

const MihuosContext = createContext<MihuosContextValue | null>(null);

function loadPersistedState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createInitialState();
    if (!parsed || typeof parsed !== 'object') return defaults;
    return {
      ...defaults,
      ...parsed,
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
        profile: {
          ...defaults.settings.profile,
          ...(parsed.settings?.profile ?? {}),
        },
        widgets: {
          ...defaults.settings.widgets,
          ...(parsed.settings?.widgets ?? {}),
        },
        notifications: {
          ...defaults.settings.notifications,
          ...(parsed.settings?.notifications ?? {}),
        },
        supabase: {
          ...defaults.settings.supabase,
          ...(parsed.settings?.supabase ?? {}),
        },
      },
    };
  } catch {
    return createInitialState();
  }
}

export const MihuosProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => loadPersistedState());
  const [activeModule, setActiveModuleState] = useState<ModuleId>('dashboard');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [celebrationKey, setCelebrationKey] = useState(0);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [backupTimestamp, setBackupTimestamp] = useState<string | null>(() => {
    try {
      const raw = localStorage.getItem(BACKUP_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { savedAt?: string };
      return parsed.savedAt ?? null;
    } catch {
      return null;
    }
  });
  const toastTimerRef = useRef<number | null>(null);

  // Sync theme, paper texture & reduced motion to document root
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', state.settings.theme);
    root.classList.toggle('paper-texture', state.settings.notifications.paperTexture);
    root.classList.toggle('reduce-motion', state.settings.notifications.reducedMotion);
  }, [
    state.settings.theme,
    state.settings.notifications.paperTexture,
    state.settings.notifications.reducedMotion,
  ]);

  // Persist to localStorage whenever state updates
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setStorageError(null);
    } catch {
      setStorageError(
        'Browser storage quota reached. Consider removing large uploaded photos or exporting a JSON backup.'
      );
    }
  }, [state]);

  // Sync hash navigation for shareable module bookmarks
  useEffect(() => {
    const hash = window.location.hash.replace('#', '') as ModuleId;
    const valid: ModuleId[] = [
      'dashboard',
      'vision',
      'habits',
      'study',
      'career',
      'projects',
      'fitness',
      'finance',
      'travel',
      'journal',
      'analytics',
      'calendar',
      'settings',
    ];
    if (valid.includes(hash)) setActiveModuleState(hash);
  }, []);

  const setActiveModule = useCallback((module: ModuleId) => {
    setActiveModuleState(module);
    window.history.replaceState(null, '', `#${module}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const notify = useCallback((text: string, tone: 'neutral' | 'success' | 'warning' = 'neutral') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    const id = `${Date.now()}`;
    setToast({ id, text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 3200);
  }, []);

  const triggerCelebration = useCallback(() => {
    if (state.settings.notifications.habitCelebration) {
      setCelebrationKey((k) => k + 1);
    }
    if (state.settings.notifications.focusSound) {
      playChime('complete');
    }
  }, [
    state.settings.notifications.habitCelebration,
    state.settings.notifications.focusSound,
  ]);

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => {
      const next = updater(prev);
      return {
        ...next,
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, []);

  const createBackupSnapshot = useCallback(() => {
    try {
      const savedAt = new Date().toISOString();
      localStorage.setItem(BACKUP_KEY, JSON.stringify({ savedAt, data: state }));
      setBackupTimestamp(savedAt);
      notify('Local backup snapshot saved.', 'success');
    } catch {
      notify('Unable to save snapshot (storage limit reached).', 'warning');
    }
  }, [state, notify]);

  const restoreBackupSnapshot = useCallback((): boolean => {
    try {
      const raw = localStorage.getItem(BACKUP_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as { data?: AppState };
      if (!parsed.data || typeof parsed.data !== 'object') return false;
      const defaults = createInitialState();
      setState({
        ...defaults,
        ...parsed.data,
        lastSavedAt: new Date().toISOString(),
      });
      notify('Backup snapshot restored.', 'success');
      return true;
    } catch {
      notify('Failed to restore backup snapshot.', 'warning');
      return false;
    }
  }, [notify]);

  const resetToDefaults = useCallback(() => {
    const fresh = createInitialState();
    setState(fresh);
    notify('Workspace reset to default structure.', 'success');
  }, [notify]);

  const clearAllRecords = useCallback(() => {
    const fresh = createInitialState();
    setState({
      ...fresh,
      priorities: [],
      studySessions: [],
      dsaProblems: [],
      jobApplications: [],
      workouts: [],
      measurements: [],
      fitnessPRs: [],
      progressPhotos: [],
      transactions: [],
      journalEntries: [],
      calendarEvents: [],
      habits: fresh.habits.map((h) => ({ ...h, completions: {}, dailyNotes: {} })),
      projects: fresh.projects.map((p) => ({ ...p, tasks: [] })),
    });
    notify('Personal logs cleared while keeping your framework.', 'neutral');
  }, [notify]);

  const importState = useCallback(
    (json: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(json) as Partial<AppState>;
        if (!parsed || typeof parsed !== 'object' || (!parsed.habits && !parsed.visionCards && !parsed.settings)) {
          return { ok: false, error: 'File does not look like a valid MIHUOS backup JSON.' };
        }
        const defaults = createInitialState();
        setState({
          ...defaults,
          ...parsed,
          settings: {
            ...defaults.settings,
            ...(parsed.settings ?? {}),
            profile: {
              ...defaults.settings.profile,
              ...(parsed.settings?.profile ?? {}),
            },
            widgets: {
              ...defaults.settings.widgets,
              ...(parsed.settings?.widgets ?? {}),
            },
            notifications: {
              ...defaults.settings.notifications,
              ...(parsed.settings?.notifications ?? {}),
            },
            supabase: {
              ...defaults.settings.supabase,
              ...(parsed.settings?.supabase ?? {}),
            },
          },
          lastSavedAt: new Date().toISOString(),
        });
        notify('MIHUOS data imported successfully.', 'success');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Invalid JSON syntax. Please check the file.' };
      }
    },
    [notify]
  );

  return (
    <MihuosContext.Provider
      value={{
        state,
        activeModule,
        setActiveModule,
        updateState,
        resetToDefaults,
        clearAllRecords,
        importState,
        createBackupSnapshot,
        restoreBackupSnapshot,
        hasBackup: Boolean(backupTimestamp),
        backupTimestamp,
        toast,
        notify,
        triggerCelebration,
        celebrationKey,
        storageError,
      }}
    >
      {children}
    </MihuosContext.Provider>
  );
};

export function useMihuos(): MihuosContextValue {
  const ctx = useContext(MihuosContext);
  if (!ctx) throw new Error('useMihuos must be used within MihuosProvider');
  return ctx;
}
