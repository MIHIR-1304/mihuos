import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Check,
  Trash2,
  Calendar,
  ImagePlus,
  ArrowUpRight,
  X,
} from 'lucide-react';
import { useMihuos } from '../store/useMihuosStore';
import type { VisionCard, VisionStatus } from '../types';
import {
  SectionHeader,
  Modal,
  StatusPill,
  ConfirmDialog,
  Reveal,
} from '../components/ui/Primitives';
import { cn, createId, formatShortDate, readFileAsDataUrl, resolveAssetUrl } from '../lib/utils';

const STATUS_TONE: Record<VisionStatus, 'olive' | 'brass' | 'neutral'> = {
  Achieved: 'olive',
  'In Progress': 'brass',
  Aspiring: 'neutral',
};

export const VisionBoardPage: React.FC = () => {
  const { state, updateState, notify, triggerCelebration } = useMihuos();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<VisionCard | null>(null);
  const [newMilestone, setNewMilestone] = useState('');
  const [newAspiration, setNewAspiration] = useState('');
  const [filterStatus, setFilterStatus] = useState<'All' | VisionStatus>('All');

  const [newCard, setNewCard] = useState({
    category: '',
    title: '',
    subtitle: '',
    targetDate: '2027-12-31',
    image: '/images/hero.jpg',
    status: 'Aspiring' as VisionStatus,
  });

  const selectedCard = state.visionCards.find((v) => v.id === selectedId) ?? null;
  const visibleCards =
    filterStatus === 'All'
      ? state.visionCards
      : state.visionCards.filter((v) => v.status === filterStatus);

  const patchSelected = (patch: Partial<VisionCard>) => {
    if (!selectedCard) return;
    updateState((prev) => ({
      ...prev,
      visionCards: prev.visionCards.map((v) =>
        v.id === selectedCard.id ? { ...v, ...patch } : v
      ),
    }));
    if (patch.status === 'Achieved' && selectedCard.status !== 'Achieved') {
      triggerCelebration();
      notify(`Vision achieved: ${selectedCard.category}`, 'success');
    }
  };

  const handleToggleMilestone = (milestoneId: string) => {
    if (!selectedCard) return;
    const updated = selectedCard.milestones.map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    const pct = updated.length
      ? Math.round((updated.filter((m) => m.completed).length / updated.length) * 100)
      : selectedCard.progress;
    patchSelected({ milestones: updated, progress: pct });
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCard || !newMilestone.trim()) return;
    const updated = [
      ...selectedCard.milestones,
      { id: createId('vm'), title: newMilestone.trim(), completed: false },
    ];
    const pct = Math.round((updated.filter((m) => m.completed).length / updated.length) * 100);
    patchSelected({ milestones: updated, progress: pct });
    setNewMilestone('');
  };

  const handleRemoveMilestone = (milestoneId: string) => {
    if (!selectedCard) return;
    const updated = selectedCard.milestones.filter((m) => m.id !== milestoneId);
    const pct = updated.length
      ? Math.round((updated.filter((m) => m.completed).length / updated.length) * 100)
      : selectedCard.progress;
    patchSelected({ milestones: updated, progress: pct });
  };

  const handleAddAspiration = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCard || !newAspiration.trim()) return;
    patchSelected({ aspirations: [...selectedCard.aspirations, newAspiration.trim()] });
    setNewAspiration('');
  };

  const handleImageUpload = async (file: File, target: 'edit' | 'create') => {
    try {
      const dataUrl = await readFileAsDataUrl(file, 2);
      if (target === 'edit') patchSelected({ image: dataUrl });
      else setNewCard((c) => ({ ...c, image: dataUrl }));
      notify('Photograph updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'warning');
    }
  };

  const handleCreateCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCard.category.trim() || !newCard.title.trim()) return;
    const nextNumber = String(state.visionCards.length + 1).padStart(2, '0');
    const created: VisionCard = {
      id: createId('vis'),
      number: nextNumber,
      category: newCard.category.trim(),
      title: newCard.title.trim(),
      subtitle: newCard.subtitle.trim() || 'A chapter of my 2027 life vision.',
      image: newCard.image.trim() || '/images/hero.jpg',
      status: newCard.status,
      targetDate: newCard.targetDate,
      progress: newCard.status === 'Achieved' ? 100 : 0,
      notes: '',
      aspirations: [],
      milestones: [],
    };
    updateState((prev) => ({ ...prev, visionCards: [...prev.visionCards, created] }));
    setNewCard({
      category: '',
      title: '',
      subtitle: '',
      targetDate: '2027-12-31',
      image: '/images/hero.jpg',
      status: 'Aspiring',
    });
    setAddModalOpen(false);
    notify('Vision card added to your board.', 'success');
  };

  return (
    <div>
      <SectionHeader
        eyebrow="Life Blueprint · 2027"
        title="My 2027 Vision Board"
        subtitle="Seven quiet pillars guiding daily discipline across career, wealth, lifestyle, travel, growth, family, and creative craft."
        actions={
          <button type="button" onClick={() => setAddModalOpen(true)} className="btn-primary">
            <Plus className="w-3.5 h-3.5" />
            Add Vision Card
          </button>
        }
      />

      {/* Status Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Aspiring', 'In Progress', 'Achieved'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilterStatus(status)}
              className={cn(
                'px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] rounded-[2px] border transition-colors',
                filterStatus === status
                  ? 'bg-espresso text-ivory border-espresso'
                  : 'bg-transparent text-warm-grey border-hairline hover:border-border-strong hover:text-charcoal'
              )}
            >
              {status}
            </button>
          ))}
        </div>
        <p className="text-xs text-warm-grey tabular-nums">
          {state.visionCards.filter((v) => v.status === 'Achieved').length} achieved ·{' '}
          {state.visionCards.length} total pillars
        </p>
      </div>

      {/* Asymmetrical Editorial Vision Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">
        {visibleCards.map((card, idx) => {
          // Give first card and every 4th card a cinematic wide span on large screens
          const isWide = idx === 0 || idx === 3 || idx === 6;
          return (
            <Reveal
              key={card.id}
              delay={Math.min(idx * 0.04, 0.25)}
              className={isWide ? 'lg:col-span-7' : 'lg:col-span-5'}
            >
              <motion.article
                whileHover={{ y: -3 }}
                transition={{ duration: 0.25 }}
                onClick={() => setSelectedId(card.id)}
                className="editorial-card editorial-card-hover overflow-hidden cursor-pointer group h-full flex flex-col"
              >
                <div className={cn('relative overflow-hidden bg-cream', isWide ? 'h-64 sm:h-72' : 'h-60')}>
                  <img
                    src={resolveAssetUrl(card.image)}
                    alt={card.category}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(to top, rgba(27,25,23,0.68) 0%, rgba(27,25,23,0.12) 55%, rgba(27,25,23,0.18) 100%)',
                    }}
                  />
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                    <span className="font-mono text-[11px] tracking-[0.2em] text-[#FDFBF7] bg-[#1B1917]/55 backdrop-blur-sm px-2.5 py-1 rounded-[2px]">
                      {card.number}
                    </span>
                    <StatusPill
                      tone={STATUS_TONE[card.status]}
                      className="bg-[#FDFBF7]/92 backdrop-blur-sm"
                    >
                      {card.status}
                    </StatusPill>
                  </div>
                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between text-[#FDFBF7]">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6DCCB]/90">
                        {card.category}
                      </p>
                      <h2 className="font-serif text-2xl sm:text-3xl font-medium leading-tight mt-0.5">
                        {card.title}
                      </h2>
                    </div>
                    <ArrowUpRight className="w-5 h-5 shrink-0 opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <p className="text-sm text-warm-grey leading-relaxed">{card.subtitle}</p>
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-subtle mb-1.5">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3 h-3" />
                        Target {formatShortDate(card.targetDate)}
                      </span>
                      <span className="font-mono text-charcoal tabular-nums">{card.progress}%</span>
                    </div>
                    <div className="h-[3px] w-full bg-cream overflow-hidden rounded-full">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${card.progress}%` }}
                        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full bg-olive"
                      />
                    </div>
                  </div>
                </div>
              </motion.article>
            </Reveal>
          );
        })}
      </div>

      {/* Vision Card Detail / Edit Modal */}
      <Modal
        open={Boolean(selectedCard)}
        onClose={() => setSelectedId(null)}
        eyebrow={selectedCard ? `${selectedCard.number} · ${selectedCard.category}` : undefined}
        title={selectedCard?.title ?? ''}
        maxWidthClass="max-w-3xl"
      >
        {selectedCard && (
          <div className="space-y-6">
            {/* Image Preview + Replace */}
            <div className="relative h-56 overflow-hidden rounded-[2px] border border-hairline bg-cream group">
              <img
                src={resolveAssetUrl(selectedCard.image)}
                alt={selectedCard.category}
                className="w-full h-full object-cover"
              />
              <label className="absolute bottom-3 right-3 inline-flex items-center gap-2 px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.14em] rounded-[2px] bg-[#FDFBF7]/95 text-[#242321] border border-[#242321]/20 shadow-editorial cursor-pointer hover:bg-white transition-colors">
                <ImagePlus className="w-3.5 h-3.5" />
                Change Photo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleImageUpload(file, 'edit');
                  }}
                />
              </label>
            </div>

            {/* Editable Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="field-label">Goal Title</label>
                <input
                  type="text"
                  value={selectedCard.title}
                  onChange={(e) => patchSelected({ title: e.target.value })}
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Category</label>
                <input
                  type="text"
                  value={selectedCard.category}
                  onChange={(e) => patchSelected({ category: e.target.value })}
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Status</label>
                <select
                  value={selectedCard.status}
                  onChange={(e) => patchSelected({ status: e.target.value as VisionStatus })}
                  className="field-input"
                >
                  <option value="Aspiring">Aspiring</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Achieved">Achieved</option>
                </select>
              </div>
              <div>
                <label className="field-label">Target Date</label>
                <input
                  type="date"
                  value={selectedCard.targetDate}
                  onChange={(e) => patchSelected({ targetDate: e.target.value })}
                  className="field-input"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="field-label mb-0">Completion Progress</label>
                <span className="font-mono text-xs text-charcoal tabular-nums">
                  {selectedCard.progress}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={selectedCard.progress}
                onChange={(e) => patchSelected({ progress: Number(e.target.value) })}
                className="w-full accent-olive"
              />
            </div>

            <div>
              <label className="field-label">Summary</label>
              <input
                type="text"
                value={selectedCard.subtitle}
                onChange={(e) => patchSelected({ subtitle: e.target.value })}
                className="field-input"
              />
            </div>

            <div>
              <label className="field-label">Personal Notes & Intentions</label>
              <textarea
                rows={3}
                value={selectedCard.notes}
                onChange={(e) => patchSelected({ notes: e.target.value })}
                placeholder="Write why this chapter matters and what disciplined execution looks like..."
                className="field-input resize-none"
              />
            </div>

            {/* Aspirations */}
            <div className="pt-4 border-t divider-hairline">
              <p className="field-label">Key Aspirations</p>
              <div className="space-y-1.5 mb-3">
                {selectedCard.aspirations.map((asp, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-3 px-3 py-2 bg-elevated border border-hairline rounded-[2px] text-sm"
                  >
                    <span className="text-charcoal">{asp}</span>
                    <button
                      type="button"
                      onClick={() =>
                        patchSelected({
                          aspirations: selectedCard.aspirations.filter((_, idx) => idx !== i),
                        })
                      }
                      className="text-subtle hover:text-terracotta"
                      aria-label="Remove aspiration"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddAspiration} className="flex gap-2">
                <input
                  type="text"
                  value={newAspiration}
                  onChange={(e) => setNewAspiration(e.target.value)}
                  placeholder="Add an aspiration..."
                  className="field-input flex-1 text-sm"
                />
                <button type="submit" className="btn-secondary">
                  Add
                </button>
              </form>
            </div>

            {/* Milestones */}
            <div className="pt-4 border-t divider-hairline">
              <p className="field-label">Milestones & Achievements</p>
              <div className="space-y-2 mb-3">
                {selectedCard.milestones.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center gap-3 px-3 py-2.5 bg-elevated border border-hairline rounded-[2px]"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleMilestone(m.id)}
                      className={cn(
                        'w-4 h-4 rounded-[2px] border flex items-center justify-center shrink-0 transition-colors',
                        m.completed
                          ? 'bg-olive border-olive text-white'
                          : 'border-border-strong hover:border-espresso'
                      )}
                      aria-label={`Toggle milestone ${m.title}`}
                    >
                      {m.completed && <Check className="w-3 h-3" />}
                    </button>
                    <span
                      className={cn(
                        'text-sm flex-1',
                        m.completed && 'line-through text-warm-grey'
                      )}
                    >
                      {m.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveMilestone(m.id)}
                      className="text-subtle hover:text-terracotta"
                      aria-label="Delete milestone"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <form onSubmit={handleAddMilestone} className="flex gap-2">
                <input
                  type="text"
                  value={newMilestone}
                  onChange={(e) => setNewMilestone(e.target.value)}
                  placeholder="Add a concrete milestone..."
                  className="field-input flex-1 text-sm"
                />
                <button type="submit" className="btn-primary">
                  Add
                </button>
              </form>
            </div>

            <div className="pt-4 border-t divider-hairline flex items-center justify-between">
              <button
                type="button"
                onClick={() => setDeleteTarget(selectedCard)}
                className="btn-ghost text-terracotta hover:bg-terracotta/10"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Vision Card
              </button>
              <button type="button" onClick={() => setSelectedId(null)} className="btn-primary">
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Vision Card Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        eyebrow="New Chapter"
        title="Add Vision Card"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleCreateCard} className="space-y-4">
          <div>
            <label className="field-label">Category Name</label>
            <input
              type="text"
              required
              value={newCard.category}
              onChange={(e) => setNewCard((c) => ({ ...c, category: e.target.value }))}
              placeholder="e.g. Intellectual Mastery"
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Headline</label>
            <input
              type="text"
              required
              value={newCard.title}
              onChange={(e) => setNewCard((c) => ({ ...c, title: e.target.value }))}
              placeholder="e.g. Lifelong Curiosity & Writing"
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Subtitle / Description</label>
            <textarea
              rows={2}
              value={newCard.subtitle}
              onChange={(e) => setNewCard((c) => ({ ...c, subtitle: e.target.value }))}
              className="field-input resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Target Date</label>
              <input
                type="date"
                value={newCard.targetDate}
                onChange={(e) => setNewCard((c) => ({ ...c, targetDate: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Status</label>
              <select
                value={newCard.status}
                onChange={(e) => setNewCard((c) => ({ ...c, status: e.target.value as VisionStatus }))}
                className="field-input"
              >
                <option value="Aspiring">Aspiring</option>
                <option value="In Progress">In Progress</option>
                <option value="Achieved">Achieved</option>
              </select>
            </div>
          </div>
          <div>
            <label className="field-label">Image URL or Upload</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCard.image}
                onChange={(e) => setNewCard((c) => ({ ...c, image: e.target.value }))}
                className="field-input flex-1"
              />
              <label className="btn-secondary cursor-pointer px-3 shrink-0">
                <ImagePlus className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleImageUpload(file, 'create');
                  }}
                />
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setAddModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Vision
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Vision Card?"
        message={`Remove "${deleteTarget?.title}" and its milestones from your 2027 vision board?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          updateState((prev) => ({
            ...prev,
            visionCards: prev.visionCards.filter((v) => v.id !== deleteTarget.id),
          }));
          setSelectedId(null);
          notify('Vision card removed.', 'neutral');
        }}
      />
    </div>
  );
};
