import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Wallet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useMihuos } from '../store/useMihuosStore';
import { EXPENSE_CATEGORIES } from '../data/seed';
import type { Transaction, TransactionType, WishlistItem } from '../types';
import {
  SectionHeader,
  ProgressRing,
  Modal,
  EmptyState,
  StatusPill,
  Reveal,
} from '../components/ui/Primitives';
import {
  cn,
  createId,
  formatCompactINR,
  formatINR,
  formatShortDate,
  getTodayISO,
} from '../lib/utils';

export const FinancePage: React.FC = () => {
  const { state, updateState, notify, triggerCelebration } = useMihuos();
  const todayISO = getTodayISO();
  const currentMonth = todayISO.slice(0, 7); // YYYY-MM

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [wishModalOpen, setWishModalOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [txFilter, setTxFilter] = useState<'all' | TransactionType>('all');

  const [txForm, setTxForm] = useState({
    type: 'savings' as TransactionType,
    amount: '',
    category: 'Savings Deposit',
    date: todayISO,
    note: '',
  });

  const [wishForm, setWishForm] = useState({
    name: '',
    category: 'Lifestyle',
    estimatedPrice: '',
    priority: 'medium' as 'high' | 'medium' | 'low',
    notes: '',
  });

  const [goalForm, setGoalForm] = useState({
    title: '',
    targetAmount: '',
    targetDate: '2027-12-31',
    notes: '',
  });

  const targetSavings = state.settings.profile.savingsGoal || 200000;

  const totals = useMemo(() => {
    const income = state.transactions
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expense = state.transactions
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const savings = state.transactions
      .filter((t) => t.type === 'savings')
      .reduce((s, t) => s + t.amount, 0);
    return { income, expense, savings, net: income - expense };
  }, [state.transactions]);

  const savingsPct = Math.min(100, Math.round((totals.savings / targetSavings) * 100));

  const monthlyExpensesByCategory = useMemo(() => {
    const map = new Map<string, number>();
    state.transactions
      .filter((t) => t.type === 'expense' && t.date.startsWith(currentMonth))
      .forEach((t) => {
        map.set(t.category, (map.get(t.category) || 0) + t.amount);
      });
    return map;
  }, [state.transactions, currentMonth]);

  const monthlyChartData = useMemo(() => {
    const months = Array.from({ length: 6 }).map((_, i) => {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - (5 - i));
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short' });
      const inSum = state.transactions
        .filter((t) => t.type === 'income' && t.date.startsWith(key))
        .reduce((s, t) => s + t.amount, 0);
      const exSum = state.transactions
        .filter((t) => t.type === 'expense' && t.date.startsWith(key))
        .reduce((s, t) => s + t.amount, 0);
      const svSum = state.transactions
        .filter((t) => t.type === 'savings' && t.date.startsWith(key))
        .reduce((s, t) => s + t.amount, 0);
      return { month: label, Income: inSum, Expenses: exSum, Savings: svSum };
    });
    return months;
  }, [state.transactions]);

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(txForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      notify('Enter a valid amount greater than zero.', 'warning');
      return;
    }
    const prevSaved = totals.savings;
    const entry: Transaction = {
      id: createId('tx'),
      type: txForm.type,
      amount,
      category: txForm.category.trim() || (txForm.type === 'income' ? 'Salary' : txForm.type === 'savings' ? 'Savings Deposit' : 'Other'),
      date: txForm.date,
      note: txForm.note.trim(),
    };
    updateState((prev) => ({
      ...prev,
      transactions: [entry, ...prev.transactions],
    }));
    if (txForm.type === 'savings' && prevSaved < targetSavings && prevSaved + amount >= targetSavings) {
      triggerCelebration();
      notify(`Target reached! You crossed ${formatINR(targetSavings)}.`, 'success');
    } else {
      notify(`${txForm.type} entry recorded (${formatINR(amount)}).`, 'success');
    }
    setTxModalOpen(false);
    setTxForm({
      type: 'savings',
      amount: '',
      category: 'Savings Deposit',
      date: todayISO,
      note: '',
    });
  };

  const filteredTx =
    txFilter === 'all'
      ? state.transactions
      : state.transactions.filter((t) => t.type === txFilter);

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Capital & Discipline"
        title="Finance & Savings"
        subtitle="Track real income, intentional expenses, and steady progress toward your ₹2,00,000 foundation. No purchases are assumed."
        actions={
          <button type="button" onClick={() => setTxModalOpen(true)} className="btn-primary">
            <Plus className="w-3.5 h-3.5" />
            Add Entry
          </button>
        }
      />

      {/* Top Savings Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Reveal className="lg:col-span-5">
          <div className="editorial-card p-6 sm:p-7 flex flex-col sm:flex-row items-center gap-6 h-full">
            <ProgressRing
              value={savingsPct}
              size={140}
              strokeWidth={8}
              color="var(--accent-brass)"
            >
              <span className="font-serif text-4xl font-medium text-charcoal tabular-nums">
                {savingsPct}%
              </span>
              <span className="text-[10px] uppercase tracking-[0.16em] text-subtle">saved</span>
            </ProgressRing>
            <div className="text-center sm:text-left space-y-1.5 flex-1">
              <p className="eyebrow">Primary Target</p>
              <h2 className="font-serif text-3xl font-medium text-charcoal tabular-nums">
                {formatINR(totals.savings)}
              </h2>
              <p className="text-xs text-warm-grey tabular-nums">
                of {formatINR(targetSavings)} goal
              </p>
              <p className="text-xs text-subtle pt-1 tabular-nums">
                Remaining: {formatINR(Math.max(0, targetSavings - totals.savings))}
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.05} className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Total Income', value: totals.income, icon: TrendingUp, color: 'text-olive' },
            { label: 'Total Expenses', value: totals.expense, icon: TrendingDown, color: 'text-terracotta' },
            { label: 'Net Cashflow', value: totals.net, icon: Wallet, color: 'text-espresso' },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="editorial-card p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-3">
                  <span className="eyebrow text-[10px]">{stat.label}</span>
                  <Icon className={cn('w-4 h-4', stat.color)} />
                </div>
                <p className="font-serif text-3xl font-medium text-charcoal tabular-nums">
                  {formatINR(stat.value)}
                </p>
              </div>
            );
          })}
        </Reveal>
      </div>

      {/* Monthly Financial Chart & Budget */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Reveal delay={0.08} className="lg:col-span-7 editorial-card p-6">
          <p className="eyebrow mb-1">6-Month Ledger</p>
          <h3 className="font-serif text-2xl font-medium text-charcoal mb-5">
            Income, Expenses & Savings
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyChartData} margin={{ left: -8, right: 8 }}>
                <CartesianGrid strokeDasharray="2 4" stroke="var(--border-hairline)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                  axisLine={false}
                  tickFormatter={(v) => formatCompactINR(Number(v))}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '2px',
                    fontSize: '12px',
                  }}
                  formatter={(v: number) => formatINR(v)}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Income" fill="var(--accent-olive)" radius={[2, 2, 0, 0]} />
                <Bar dataKey="Expenses" fill="var(--accent-terracotta)" radius={[2, 2, 0, 0]} />
                <Bar dataKey="Savings" fill="var(--accent-brass)" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="lg:col-span-5 editorial-card p-6">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <p className="eyebrow mb-1">Monthly Allocation</p>
              <h3 className="font-serif text-2xl font-medium text-charcoal">Budget Limits</h3>
            </div>
            <span className="text-[11px] font-mono text-subtle">{currentMonth}</span>
          </div>
          <div className="space-y-4">
            {state.budgets.map((b) => {
              const spent = monthlyExpensesByCategory.get(b.category) || 0;
              const pct = b.monthlyLimit > 0 ? Math.min(100, Math.round((spent / b.monthlyLimit) * 100)) : 0;
              const over = spent > b.monthlyLimit;
              return (
                <div key={b.id}>
                  <div className="flex items-center justify-between text-xs mb-1 gap-2">
                    <span className="font-medium text-charcoal">{b.category}</span>
                    <div className="flex items-center gap-1.5 font-mono tabular-nums">
                      <span className={over ? 'text-terracotta' : 'text-warm-grey'}>
                        {formatINR(spent)}
                      </span>
                      <span className="text-subtle">/</span>
                      <input
                        type="number"
                        min={0}
                        step={500}
                        value={b.monthlyLimit}
                        onChange={(e) =>
                          updateState((prev) => ({
                            ...prev,
                            budgets: prev.budgets.map((x) =>
                              x.id === b.id
                                ? { ...x, monthlyLimit: Math.max(0, Number(e.target.value) || 0) }
                                : x
                            ),
                          }))
                        }
                        aria-label={`Monthly limit for ${b.category}`}
                        className="w-20 bg-elevated border border-hairline rounded-[2px] px-1.5 py-0.5 text-right text-charcoal text-xs"
                      />
                    </div>
                  </div>
                  <div className="h-[4px] bg-cream rounded-full overflow-hidden">
                    <div
                      className={cn('h-full transition-all', over ? 'bg-terracotta' : 'bg-olive')}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>

      {/* Transactions & Savings Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 editorial-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <p className="eyebrow mb-1">Ledger</p>
              <h3 className="font-serif text-2xl font-medium text-charcoal">Transaction History</h3>
            </div>
            <div className="flex gap-1">
              {(['all', 'income', 'expense', 'savings'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setTxFilter(f)}
                  className={cn(
                    'px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] rounded-[2px] border',
                    txFilter === f
                      ? 'bg-espresso text-ivory border-espresso'
                      : 'border-hairline text-warm-grey'
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {filteredTx.length === 0 ? (
            <EmptyState
              icon={<PiggyBank className="w-5 h-5" />}
              title="No transactions recorded yet"
              description="Record your real income, expenses, or savings deposits to activate live cashflow insights."
              action={
                <button type="button" onClick={() => setTxModalOpen(true)} className="btn-secondary">
                  Add First Entry
                </button>
              }
            />
          ) : (
            <div className="divide-y divider-hairline max-h-[380px] overflow-y-auto">
              {filteredTx.map((t) => (
                <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-charcoal">{t.category}</p>
                      <StatusPill
                        tone={
                          t.type === 'income'
                            ? 'olive'
                            : t.type === 'savings'
                            ? 'brass'
                            : 'terracotta'
                        }
                        className="py-0 px-1.5 text-[9px]"
                      >
                        {t.type}
                      </StatusPill>
                    </div>
                    <p className="text-xs text-subtle mt-0.5 truncate">
                      {formatShortDate(t.date)}
                      {t.note ? ` · ${t.note}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={cn(
                        'font-mono text-sm font-medium tabular-nums',
                        t.type === 'expense' ? 'text-terracotta' : 'text-charcoal'
                      )}
                    >
                      {t.type === 'expense' ? '−' : '+'}
                      {formatINR(t.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          transactions: prev.transactions.filter((x) => x.id !== t.id),
                        }))
                      }
                      className="text-subtle hover:text-terracotta p-1"
                      aria-label="Delete transaction"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 editorial-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow mb-1">Dedicated Funds</p>
              <h3 className="font-serif text-2xl font-medium text-charcoal">Savings Goals</h3>
            </div>
            <button
              type="button"
              onClick={() => setGoalModalOpen(true)}
              className="btn-secondary py-1.5 px-3 text-[10px]"
            >
              <Plus className="w-3 h-3" /> Add Goal
            </button>
          </div>
          <div className="space-y-3">
            {state.savingsGoals.map((g) => {
              const current = g.id === 'sg_main' ? totals.savings : g.currentAmount;
              const pct = g.targetAmount > 0 ? Math.min(100, Math.round((current / g.targetAmount) * 100)) : 0;
              return (
                <div key={g.id} className="p-4 border border-hairline bg-elevated rounded-[2px] space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-sm text-charcoal">{g.title}</p>
                      {g.targetDate && (
                        <p className="text-[10px] font-mono text-subtle">
                          Target {formatShortDate(g.targetDate)}
                        </p>
                      )}
                    </div>
                    {g.id !== 'sg_main' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            savingsGoals: prev.savingsGoals.filter((x) => x.id !== g.id),
                          }))
                        }
                        className="text-subtle hover:text-terracotta"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex justify-between text-xs font-mono tabular-nums">
                    <span className="text-charcoal">{formatINR(current)}</span>
                    <span className="text-warm-grey">{formatINR(g.targetAmount)}</span>
                  </div>
                  <div className="h-[4px] bg-cream rounded-full overflow-hidden">
                    <div className="h-full bg-brass" style={{ width: `${pct}%` }} />
                  </div>
                  {g.id !== 'sg_main' && (
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[10px] text-subtle">Update saved (₹):</span>
                      <input
                        type="number"
                        min={0}
                        value={g.currentAmount}
                        onChange={(e) =>
                          updateState((prev) => ({
                            ...prev,
                            savingsGoals: prev.savingsGoals.map((x) =>
                              x.id === g.id
                                ? { ...x, currentAmount: Math.max(0, Number(e.target.value) || 0) }
                                : x
                            ),
                          }))
                        }
                        className="field-input py-1 px-2 text-xs font-mono w-28"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Purchase Wishlist */}
      <Reveal delay={0.1}>
        <div className="editorial-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <p className="eyebrow mb-1">Earned Rewards</p>
              <h3 className="font-serif text-3xl font-medium text-charcoal">Purchase Wishlist</h3>
            </div>
            <button
              type="button"
              onClick={() => setWishModalOpen(true)}
              className="btn-secondary"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Item
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {state.wishlist.map((item) => (
              <div key={item.id} className="p-4 border border-hairline bg-elevated rounded-[2px] flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-subtle">
                        {item.category}
                      </p>
                      <h4 className="font-serif text-2xl font-medium text-charcoal mt-0.5">
                        {item.name}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateState((prev) => ({
                          ...prev,
                          wishlist: prev.wishlist.filter((x) => x.id !== item.id),
                        }))
                      }
                      className="text-subtle hover:text-terracotta"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="font-mono text-sm text-espresso mt-1.5 tabular-nums">
                    Est. {formatINR(item.estimatedPrice)}
                  </p>
                  {item.notes && <p className="text-xs text-warm-grey mt-1.5">{item.notes}</p>}
                </div>

                <div className="flex items-center justify-between pt-3 border-t divider-hairline">
                  <StatusPill
                    tone={
                      item.status === 'Purchased'
                        ? 'olive'
                        : item.status === 'Saving'
                        ? 'brass'
                        : 'neutral'
                    }
                  >
                    {item.status}
                  </StatusPill>
                  <select
                    value={item.status}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        wishlist: prev.wishlist.map((x) =>
                          x.id === item.id
                            ? { ...x, status: e.target.value as WishlistItem['status'] }
                            : x
                        ),
                      }))
                    }
                    className="field-input py-1 px-2 text-xs w-28"
                    aria-label={`Status for ${item.name}`}
                  >
                    <option>Dreaming</option>
                    <option>Saving</option>
                    <option>Purchased</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      {/* Add Transaction Modal */}
      <Modal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        eyebrow="Ledger Entry"
        title="Add Transaction"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleAddTransaction} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {(['income', 'expense', 'savings'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() =>
                  setTxForm((f) => ({
                    ...f,
                    type: t,
                    category:
                      t === 'savings'
                        ? 'Savings Deposit'
                        : t === 'income'
                        ? 'Salary / Stipend'
                        : EXPENSE_CATEGORIES[0],
                  }))
                }
                className={cn(
                  'py-2 text-[11px] uppercase tracking-[0.14em] rounded-[2px] border',
                  txForm.type === t
                    ? 'bg-espresso text-ivory border-espresso'
                    : 'border-hairline text-warm-grey'
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Amount (₹)</label>
              <input
                type="number"
                required
                min={1}
                step="any"
                value={txForm.amount}
                onChange={(e) => setTxForm((f) => ({ ...f, amount: e.target.value }))}
                placeholder="5000"
                className="field-input font-mono"
              />
            </div>
            <div>
              <label className="field-label">Date</label>
              <input
                type="date"
                required
                value={txForm.date}
                onChange={(e) => setTxForm((f) => ({ ...f, date: e.target.value }))}
                className="field-input"
              />
            </div>
          </div>
          <div>
            <label className="field-label">Category</label>
            {txForm.type === 'expense' ? (
              <select
                value={txForm.category}
                onChange={(e) => setTxForm((f) => ({ ...f, category: e.target.value }))}
                className="field-input"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={txForm.category}
                onChange={(e) => setTxForm((f) => ({ ...f, category: e.target.value }))}
                className="field-input"
              />
            )}
          </div>
          <div>
            <label className="field-label">Note</label>
            <input
              type="text"
              value={txForm.note}
              onChange={(e) => setTxForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="Optional description"
              className="field-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setTxModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Record Entry
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Wishlist Item Modal */}
      <Modal
        open={wishModalOpen}
        onClose={() => setWishModalOpen(false)}
        eyebrow="Future Reward"
        title="Add Wishlist Item"
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!wishForm.name.trim()) return;
            updateState((prev) => ({
              ...prev,
              wishlist: [
                ...prev.wishlist,
                {
                  id: createId('wl'),
                  name: wishForm.name.trim(),
                  category: wishForm.category.trim() || 'Lifestyle',
                  estimatedPrice: Math.max(0, Number(wishForm.estimatedPrice) || 0),
                  priority: wishForm.priority,
                  status: 'Dreaming',
                  notes: wishForm.notes.trim(),
                },
              ],
            }));
            setWishModalOpen(false);
            setWishForm({ name: '', category: 'Lifestyle', estimatedPrice: '', priority: 'medium', notes: '' });
            notify('Wishlist item added.', 'success');
          }}
          className="space-y-4"
        >
          <div>
            <label className="field-label">Item Name</label>
            <input
              type="text"
              required
              value={wishForm.name}
              onChange={(e) => setWishForm((f) => ({ ...f, name: e.target.value }))}
              className="field-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Category</label>
              <input
                type="text"
                value={wishForm.category}
                onChange={(e) => setWishForm((f) => ({ ...f, category: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Estimated Price (₹)</label>
              <input
                type="number"
                min={0}
                value={wishForm.estimatedPrice}
                onChange={(e) => setWishForm((f) => ({ ...f, estimatedPrice: e.target.value }))}
                className="field-input font-mono"
              />
            </div>
          </div>
          <div>
            <label className="field-label">Notes</label>
            <input
              type="text"
              value={wishForm.notes}
              onChange={(e) => setWishForm((f) => ({ ...f, notes: e.target.value }))}
              className="field-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setWishModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Add Item
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Savings Goal Modal */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        eyebrow="Dedicated Reserve"
        title="New Savings Goal"
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!goalForm.title.trim()) return;
            updateState((prev) => ({
              ...prev,
              savingsGoals: [
                ...prev.savingsGoals,
                {
                  id: createId('sg'),
                  title: goalForm.title.trim(),
                  targetAmount: Math.max(1, Number(goalForm.targetAmount) || 10000),
                  currentAmount: 0,
                  targetDate: goalForm.targetDate,
                  notes: goalForm.notes.trim(),
                },
              ],
            }));
            setGoalModalOpen(false);
            setGoalForm({ title: '', targetAmount: '', targetDate: '2027-12-31', notes: '' });
            notify('Savings goal created.', 'success');
          }}
          className="space-y-4"
        >
          <div>
            <label className="field-label">Goal Title</label>
            <input
              type="text"
              required
              value={goalForm.title}
              onChange={(e) => setGoalForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Northeast Travel Fund"
              className="field-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Target Amount (₹)</label>
              <input
                type="number"
                required
                min={1}
                value={goalForm.targetAmount}
                onChange={(e) => setGoalForm((f) => ({ ...f, targetAmount: e.target.value }))}
                className="field-input font-mono"
              />
            </div>
            <div>
              <label className="field-label">Target Date</label>
              <input
                type="date"
                value={goalForm.targetDate}
                onChange={(e) => setGoalForm((f) => ({ ...f, targetDate: e.target.value }))}
                className="field-input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setGoalModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Goal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
