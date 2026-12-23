export function createId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysISO(iso: string, delta: number): string {
  const d = parseISO(iso);
  d.setDate(d.getDate() + delta);
  return toISO(d);
}

export function getRecentDaysISO(count: number, endISO = getTodayISO()): string[] {
  const days: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    days.push(addDaysISO(endISO, -i));
  }
  return days;
}

export function getStartOfWeekISO(iso = getTodayISO()): string {
  const d = parseISO(iso);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  d.setDate(d.getDate() + diff);
  return toISO(d);
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const d = parseISO(iso);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatFullDate(iso: string): string {
  if (!iso) return '—';
  const d = parseISO(iso);
  return d.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatDayLabel(iso: string): string {
  return parseISO(iso).toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatINR(amount: number, showDecimals = false): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: showDecimals ? 2 : 0,
    minimumFractionDigits: showDecimals ? 2 : 0,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatCompactINR(amount: number): string {
  if (Math.abs(amount) >= 10000000) return `₹${(amount / 10000000).toFixed(2)}Cr`;
  if (Math.abs(amount) >= 100000) return `₹${(amount / 100000).toFixed(2)}L`;
  if (Math.abs(amount) >= 1000) return `₹${(amount / 1000).toFixed(1)}k`;
  return `₹${Math.round(amount)}`;
}

export function getTimeGreeting(name: string, style: 'time' | 'classic' = 'time'): string {
  if (style === 'classic') return `Good Morning, ${name}.`;
  const h = new Date().getHours();
  if (h < 12) return `Good Morning, ${name}.`;
  if (h < 17) return `Good Afternoon, ${name}.`;
  return `Good Evening, ${name}.`;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function calculateHabitStreak(completions: Record<string, boolean>, todayISO = getTodayISO()): number {
  let streak = 0;
  let cursor = completions[todayISO] ? todayISO : addDaysISO(todayISO, -1);
  while (completions[cursor]) {
    streak++;
    cursor = addDaysISO(cursor, -1);
    if (streak > 3650) break;
  }
  return streak;
}

export function calculateBestHabitStreak(completions: Record<string, boolean>): number {
  const dates = Object.keys(completions)
    .filter((k) => completions[k])
    .sort();
  if (dates.length === 0) return 0;
  let best = 1;
  let current = 1;
  for (let i = 1; i < dates.length; i++) {
    const expected = addDaysISO(dates[i - 1], 1);
    if (dates[i] === expected) {
      current++;
      best = Math.max(best, current);
    } else {
      current = 1;
    }
  }
  return best;
}

export function calculateDailyOverallStreak(
  habits: Array<{ completions: Record<string, boolean> }>,
  todayISO = getTodayISO()
): number {
  if (habits.length === 0) return 0;
  const hasAny = (iso: string) => habits.some((h) => h.completions[iso]);
  let streak = 0;
  let cursor = hasAny(todayISO) ? todayISO : addDaysISO(todayISO, -1);
  while (hasAny(cursor)) {
    streak++;
    cursor = addDaysISO(cursor, -1);
    if (streak > 3650) break;
  }
  return streak;
}

export function downloadTextFile(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function toCSV<T extends Record<string, unknown>>(rows: T[], headers?: string[]): string {
  if (rows.length === 0) return headers ? headers.join(',') : '';
  const cols = headers ?? Object.keys(rows[0]);
  const escape = (val: unknown) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [
    cols.join(','),
    ...rows.map((r) => cols.map((c) => escape(r[c])).join(',')),
  ].join('\n');
}

export function readFileAsDataUrl(file: File, maxSizeMB = 2.5): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > maxSizeMB * 1024 * 1024) {
      reject(new Error(`Image must be smaller than ${maxSizeMB} MB for local browser storage.`));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export function safeExternalUrl(url?: string): string | null {
  if (!url || !url.trim()) return null;
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return null;
}

export function resolveAssetUrl(path?: string): string {
  if (!path) return '';
  if (/^(https?:|data:|blob:)/i.test(path)) return path;
  const clean = path.replace(/^\.?\//, '');
  const base = import.meta.env.BASE_URL || './';
  return base.endsWith('/') ? `${base}${clean}` : `${base}/${clean}`;
}
