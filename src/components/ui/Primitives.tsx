import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertTriangle } from 'lucide-react';
import { cn } from '../../lib/utils';

/* ---------------- Animated Progress Ring ---------------- */
interface ProgressRingProps {
  value: number; // 0..100
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  children?: React.ReactNode;
  className?: string;
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  value,
  size = 112,
  strokeWidth = 6,
  color = 'var(--accent-olive)',
  trackColor = 'var(--border-hairline)',
  children,
  className,
}) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className={cn('relative inline-flex items-center justify-center shrink-0', className)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
};

/* ---------------- Animated Counter ---------------- */
interface AnimatedCounterProps {
  value: number;
  duration?: number;
  format?: (val: number) => string;
  className?: string;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  duration = 650,
  format = (n) => String(Math.round(n)),
  className,
}) => {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const start = display;
    const diff = value - start;
    if (Math.abs(diff) < 0.01) {
      setDisplay(value);
      return;
    }
    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(start + diff * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
      else setDisplay(value);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration]);

  return <span className={cn('tabular-nums', className)}>{format(display)}</span>;
};

/* ---------------- Editorial Section Header ---------------- */
interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  eyebrow,
  title,
  subtitle,
  actions,
  className,
}) => (
  <div
    className={cn(
      'flex flex-col gap-4 pb-6 mb-8 border-b divider-hairline md:flex-row md:items-end md:justify-between',
      className
    )}
  >
    <div className="max-w-2xl">
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <h1 className="font-serif text-4xl sm:text-5xl font-medium text-charcoal leading-[1.06]">
        {title}
      </h1>
      {subtitle && <p className="mt-2.5 text-sm leading-relaxed text-warm-grey">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
  </div>
);

/* ---------------- Modal ---------------- */
interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  eyebrow,
  maxWidthClass = 'max-w-2xl',
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#1B1917]/55 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.985 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'relative z-10 w-full max-h-[90vh] flex flex-col bg-surface border border-hairline rounded-[2px] shadow-editorial-lg overflow-hidden',
              maxWidthClass
            )}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b divider-hairline bg-elevated">
              <div>
                {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal leading-tight">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-2 text-warm-grey hover:text-charcoal hover:bg-cream rounded-[2px] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 py-5 flex-1">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

/* ---------------- Confirm Dialog ---------------- */
interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  destructive?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  onConfirm,
  onCancel,
  destructive = true,
}) => (
  <Modal open={open} onClose={onCancel} title={title} maxWidthClass="max-w-md">
    <div className="space-y-5">
      <div className="flex items-start gap-3 text-sm leading-relaxed text-warm-grey">
        {destructive && <AlertTriangle className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />}
        <p>{message}</p>
      </div>
      <div className="flex items-center justify-end gap-2.5 pt-2 border-t divider-hairline">
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onCancel();
          }}
          className={cn(
            'btn-primary',
            destructive && '!bg-terracotta !text-white hover:opacity-90'
          )}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </Modal>
);

/* ---------------- Empty State ---------------- */
interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
}) => (
  <div
    className={cn(
      'flex flex-col items-center justify-center text-center px-6 py-12 border border-dashed border-border-strong bg-elevated/60 rounded-[2px]',
      className
    )}
  >
    <div className="w-11 h-11 rounded-full bg-cream flex items-center justify-center text-espresso mb-4">
      {icon}
    </div>
    <h3 className="font-serif text-2xl font-medium text-charcoal mb-1.5">{title}</h3>
    <p className="text-sm text-warm-grey max-w-md leading-relaxed mb-5">{description}</p>
    {action}
  </div>
);

/* ---------------- Status Pill ---------------- */
export const StatusPill: React.FC<{
  children: React.ReactNode;
  tone?: 'olive' | 'espresso' | 'brass' | 'terracotta' | 'neutral';
  className?: string;
}> = ({ children, tone = 'neutral', className }) => {
  const map: Record<string, string> = {
    olive: 'bg-[var(--accent-olive-soft)] text-olive border-olive/20',
    espresso: 'bg-espresso/10 text-espresso border-espresso/20',
    brass: 'bg-brass/15 text-brass border-brass/25',
    terracotta: 'bg-terracotta/12 text-terracotta border-terracotta/25',
    neutral: 'bg-cream text-warm-grey border-hairline',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] border rounded-[2px]',
        map[tone],
        className
      )}
    >
      {children}
    </span>
  );
};

/* ---------------- Reveal Wrapper ---------------- */
export const Reveal: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
}> = ({ children, delay = 0, className }) => (
  <motion.div
    initial={{ opacity: 0, y: 14 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);
