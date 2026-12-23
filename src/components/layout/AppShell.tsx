import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Sparkles,
  CheckSquare,
  Timer,
  Briefcase,
  Kanban,
  Dumbbell,
  Wallet,
  Compass,
  BookOpen,
  BarChart3,
  Calendar,
  Settings,
  Menu,
  X,
  AlertCircle,
} from 'lucide-react';
import type { ModuleId } from '../../types';
import { useMihuos } from '../../store/useMihuosStore';
import { cn } from '../../lib/utils';

export interface NavItem {
  id: ModuleId;
  label: string;
  section: string;
  icon: React.FC<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Overview', section: 'Command', icon: LayoutDashboard },
  { id: 'vision', label: '2027 Vision', section: 'Command', icon: Sparkles },
  { id: 'calendar', label: 'Planner', section: 'Command', icon: Calendar },
  { id: 'habits', label: 'Daily Routine', section: 'Execution', icon: CheckSquare },
  { id: 'study', label: 'Study & Focus', section: 'Execution', icon: Timer },
  { id: 'career', label: 'Career & DSA', section: 'Execution', icon: Briefcase },
  { id: 'projects', label: 'Projects Studio', section: 'Execution', icon: Kanban },
  { id: 'fitness', label: 'Fitness', section: 'Life', icon: Dumbbell },
  { id: 'finance', label: 'Finance', section: 'Life', icon: Wallet },
  { id: 'travel', label: 'Travel', section: 'Life', icon: Compass },
  { id: 'journal', label: 'Journal', section: 'Reflection', icon: BookOpen },
  { id: 'analytics', label: 'Analytics', section: 'Reflection', icon: BarChart3 },
  { id: 'settings', label: 'Settings', section: 'System', icon: Settings },
];

const NAV_SECTIONS = ['Command', 'Execution', 'Life', 'Reflection', 'System'];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeModule, setActiveModule, state, toast, storageError } = useMihuos();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [clockText, setClockText] = useState('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
      );
    };
    updateClock();
    const id = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(id);
  }, []);

  const handleSelect = (id: ModuleId) => {
    setActiveModule(id);
    setMobileOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-surface border-r divider-hairline">
      {/* Wordmark */}
      <div className="px-6 pt-5 pb-4 border-b divider-hairline">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="text-left group w-full"
        >
          <div className="flex items-baseline justify-between">
            <span className="font-serif text-[25px] font-semibold tracking-[0.06em] text-charcoal">
              {state.settings.profile.brandName}
            </span>
            <span className="text-[10px] font-mono tracking-[0.16em] text-warm-grey">
              {state.settings.profile.targetYear}
            </span>
          </div>
          <p className="mt-0.5 text-[9px] uppercase tracking-[0.18em] text-warm-grey">
            Design Your Days. Build Your Dreams.
          </p>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3.5 space-y-3.5" aria-label="Primary navigation">
        {NAV_SECTIONS.map((section) => {
          const items = NAV_ITEMS.filter((n) => n.section === section);
          return (
            <div key={section}>
              <p className="px-3 mb-1 text-[9px] font-medium uppercase tracking-[0.2em] text-subtle">
                {section}
              </p>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'relative w-full flex items-center gap-3 px-3 py-1.5 text-[12.5px] rounded-[2px] transition-colors duration-200',
                        active
                          ? 'text-charcoal font-medium'
                          : 'text-warm-grey hover:text-charcoal hover:bg-cream/60'
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="nav-active-indicator"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          className="absolute inset-0 bg-cream rounded-[2px] border-l-2 border-espresso"
                        />
                      )}
                      <Icon className="relative z-10 w-[15px] h-[15px] shrink-0" />
                      <span className="relative z-10 truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Footer status */}
      <div className="px-6 py-3 border-t divider-hairline bg-elevated/70">
        <div className="flex items-center justify-between text-[11px] text-warm-grey">
          <span className="truncate font-medium text-charcoal">{state.settings.profile.name}</span>
          <span className="font-mono tabular-nums">{clockText}</span>
        </div>
        <div className="mt-1.5 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-olive">
          <span className="w-1.5 h-1.5 rounded-full bg-olive" />
          Local Archive Active
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-ivory text-charcoal">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 fixed inset-y-0 left-0 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 inset-x-0 h-14 z-30 bg-surface/95 backdrop-blur-sm border-b divider-hairline px-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation menu"
          className="p-2 -ml-2 text-charcoal hover:bg-cream rounded-[2px]"
        >
          <Menu className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="font-serif text-xl font-semibold tracking-[0.08em] text-charcoal"
        >
          {state.settings.profile.brandName}
        </button>
        <span className="text-[11px] font-mono tabular-nums text-warm-grey">{clockText}</span>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#1B1917]/50"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-[272px] max-w-[82vw] h-full z-10 shadow-editorial-lg"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="absolute top-4 right-4 z-20 p-1.5 text-warm-grey hover:text-charcoal rounded-[2px]"
              >
                <X className="w-4 h-4" />
              </button>
              {renderSidebarContent()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 lg:pl-[248px] pt-14 lg:pt-0 min-h-screen w-full">
        {storageError && (
          <div className="bg-terracotta/12 border-b border-terracotta/25 px-6 py-2.5 text-xs text-terracotta flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{storageError}</span>
          </div>
        )}
        <div className="max-w-[1380px] mx-auto px-4 sm:px-7 lg:px-10 py-6 sm:py-9 lg:py-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeModule}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Quiet Editorial Footer */}
        <footer className="max-w-[1380px] mx-auto px-4 sm:px-7 lg:px-10 pb-8 pt-4 border-t divider-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-subtle">
          <span className="font-serif italic text-sm text-warm-grey">
            “{state.settings.profile.tagline}”
          </span>
          <span className="uppercase tracking-[0.16em]">
            {state.settings.profile.brandName} · Edition {state.settings.profile.targetYear}
          </span>
        </footer>
      </main>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-5 right-5 z-[80] px-4 py-3 bg-charcoal text-ivory text-xs tracking-[0.04em] rounded-[2px] shadow-editorial-lg border border-white/10 flex items-center gap-2.5 max-w-sm"
            role="status"
          >
            <span
              className={cn(
                'w-1.5 h-1.5 rounded-full shrink-0',
                toast.tone === 'success'
                  ? 'bg-[#B4B28F]'
                  : toast.tone === 'warning'
                  ? 'bg-[#D68C72]'
                  : 'bg-[#C6A475]'
              )}
            />
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
