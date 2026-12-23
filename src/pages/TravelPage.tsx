import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Plus,
  Check,
  Trash2,
  MapPin,
  ArrowUpRight,
  ImagePlus,
  Compass,
} from 'lucide-react';
import { useMihuos } from '../store/useMihuosStore';
import type { TravelDestination } from '../types';
import {
  SectionHeader,
  Modal,
  StatusPill,
  Reveal,
} from '../components/ui/Primitives';
import { cn, createId, formatINR, readFileAsDataUrl, resolveAssetUrl } from '../lib/utils';

export const TravelPage: React.FC = () => {
  const { state, updateState, notify, triggerCelebration } = useMihuos();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addDestOpen, setAddDestOpen] = useState(false);
  const [addAdvOpen, setAddAdvOpen] = useState(false);
  const [newCheckItem, setNewCheckItem] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Planned' | 'Visited'>('All');

  const [destForm, setDestForm] = useState({
    name: '',
    region: '',
    country: '',
    estimatedBudget: '50000',
    targetYear: '2027',
    image: '/images/travel.jpg',
    notes: '',
  });

  const [advForm, setAdvForm] = useState({
    title: '',
    location: '',
    targetYear: '2027',
    notes: '',
  });

  const selected = state.destinations.find((d) => d.id === selectedId) ?? null;

  const visibleDestinations =
    statusFilter === 'All'
      ? state.destinations
      : state.destinations.filter((d) => d.status === statusFilter);

  const totalPlannedBudget = state.destinations
    .filter((d) => d.status === 'Planned')
    .reduce((s, d) => s + d.estimatedBudget, 0);

  const patchDest = (id: string, patch: Partial<TravelDestination>) => {
    const prevDest = state.destinations.find((d) => d.id === id);
    updateState((prev) => ({
      ...prev,
      destinations: prev.destinations.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
    if (patch.status === 'Visited' && prevDest?.status !== 'Visited') {
      triggerCelebration();
      notify(`Journey completed: ${prevDest?.name}!`, 'success');
    }
  };

  const handlePhotoUpload = async (file: File) => {
    if (!selected) return;
    try {
      const url = await readFileAsDataUrl(file, 2);
      patchDest(selected.id, { image: url });
      notify('Destination photo updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed.', 'warning');
    }
  };

  return (
    <div className="space-y-10">
      <SectionHeader
        eyebrow="Horizons & Expeditions"
        title="Travel & Adventure Explorer"
        subtitle="Curated places to breathe deeply, witness scale, and collect memories earned through discipline."
        actions={
          <button type="button" onClick={() => setAddDestOpen(true)} className="btn-primary">
            <Plus className="w-3.5 h-3.5" />
            Add Destination
          </button>
        }
      />

      {/* Filter & Budget Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-1.5">
          {(['All', 'Planned', 'Visited'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={cn(
                'px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] rounded-[2px] border',
                statusFilter === s
                  ? 'bg-espresso text-ivory border-espresso'
                  : 'border-hairline text-warm-grey hover:border-border-strong'
              )}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="text-xs text-warm-grey tabular-nums">
          {state.destinations.filter((d) => d.status === 'Visited').length} visited · Planned est.:{' '}
          <strong className="text-charcoal font-mono">{formatINR(totalPlannedBudget)}</strong>
        </div>
      </div>

      {/* Editorial Destination Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">
        {visibleDestinations.map((dest, idx) => {
          const wide = idx === 0 || idx === 3;
          return (
            <Reveal
              key={dest.id}
              delay={Math.min(idx * 0.04, 0.24)}
              className={wide ? 'lg:col-span-6' : 'lg:col-span-4'}
            >
              <motion.article
                whileHover={{ y: -3 }}
                transition={{ duration: 0.25 }}
                onClick={() => setSelectedId(dest.id)}
                className="editorial-card editorial-card-hover overflow-hidden cursor-pointer group h-full flex flex-col"
              >
                <div className={cn('relative overflow-hidden bg-cream', wide ? 'h-64' : 'h-52')}>
                  <img
                    src={resolveAssetUrl(dest.image)}
                    alt={dest.name}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(to top, rgba(27,25,23,0.68) 0%, rgba(27,25,23,0.08) 55%, transparent 100%)',
                    }}
                  />
                  <div className="absolute top-3.5 right-3.5">
                    <StatusPill
                      tone={dest.status === 'Visited' ? 'olive' : 'neutral'}
                      className="bg-[#FDFBF7]/92 backdrop-blur-sm"
                    >
                      {dest.status}
                    </StatusPill>
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-[#FDFBF7]">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-[#E6DCCB]/90 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {dest.country}
                      </p>
                      <h2 className="font-serif text-3xl font-medium leading-tight">{dest.name}</h2>
                    </div>
                    <ArrowUpRight className="w-5 h-5 opacity-80 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <p className="text-xs text-warm-grey">{dest.region}</p>
                  <div className="flex items-center justify-between text-[11px] font-mono border-t divider-hairline pt-2.5">
                    <span className="text-charcoal tabular-nums">{formatINR(dest.estimatedBudget)}</span>
                    <span className="text-subtle">{dest.targetYear}</span>
                  </div>
                </div>
              </motion.article>
            </Reveal>
          );
        })}
      </div>

      {/* Adventure Wishlist */}
      <Reveal delay={0.1}>
        <div className="editorial-card p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <p className="eyebrow mb-1">Bucket List</p>
              <h3 className="font-serif text-3xl font-medium text-charcoal flex items-center gap-2.5">
                <Compass className="w-6 h-6 text-olive" />
                Adventure Wishlist
              </h3>
            </div>
            <button type="button" onClick={() => setAddAdvOpen(true)} className="btn-secondary">
              <Plus className="w-3.5 h-3.5" />
              Add Adventure
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {state.adventures.map((adv) => {
              const done = adv.status === 'Completed';
              return (
                <div
                  key={adv.id}
                  className={cn(
                    'p-4 rounded-[2px] border flex items-start gap-3 transition-colors',
                    done
                      ? 'bg-[var(--accent-olive-soft)] border-olive/30'
                      : 'bg-elevated border-hairline'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => {
                      const next = done ? 'Planned' : 'Completed';
                      updateState((prev) => ({
                        ...prev,
                        adventures: prev.adventures.map((a) =>
                          a.id === adv.id ? { ...a, status: next } : a
                        ),
                      }));
                      if (next === 'Completed') {
                        triggerCelebration();
                        notify(`Adventure unlocked: ${adv.title}!`, 'success');
                      }
                    }}
                    className={cn(
                      'mt-0.5 w-5 h-5 rounded-[2px] border flex items-center justify-center shrink-0',
                      done ? 'bg-olive border-olive text-white' : 'border-border-strong'
                    )}
                    aria-label={`Toggle ${adv.title}`}
                  >
                    {done && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={cn('text-sm font-medium', done ? 'line-through text-warm-grey' : 'text-charcoal')}>
                      {adv.title}
                    </p>
                    <p className="text-[11px] text-subtle mt-0.5">
                      {adv.location} · {adv.targetYear}
                    </p>
                    {adv.notes && <p className="text-xs text-warm-grey mt-1">{adv.notes}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateState((prev) => ({
                        ...prev,
                        adventures: prev.adventures.filter((a) => a.id !== adv.id),
                      }))
                    }
                    className="text-subtle hover:text-terracotta"
                    aria-label="Delete adventure"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </Reveal>

      {/* Destination Detail Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelectedId(null)}
        eyebrow={selected ? `${selected.country} · ${selected.region}` : undefined}
        title={selected?.name ?? ''}
        maxWidthClass="max-w-2xl"
      >
        {selected && (
          <div className="space-y-5">
            <div className="relative h-52 overflow-hidden rounded-[2px] border border-hairline bg-cream">
              <img src={resolveAssetUrl(selected.image)} alt={selected.name} className="w-full h-full object-cover" />
              <label className="absolute bottom-3 right-3 inline-flex items-center gap-2 px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.14em] rounded-[2px] bg-[#FDFBF7]/95 text-[#242321] border border-[#242321]/20 shadow-editorial cursor-pointer hover:bg-white transition-colors">
                <ImagePlus className="w-3.5 h-3.5" />
                Update Photo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handlePhotoUpload(f);
                  }}
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="field-label text-[10px]">Status</label>
                <select
                  value={selected.status}
                  onChange={(e) =>
                    patchDest(selected.id, { status: e.target.value as 'Planned' | 'Visited' })
                  }
                  className="field-input text-xs"
                >
                  <option>Planned</option>
                  <option>Visited</option>
                </select>
              </div>
              <div>
                <label className="field-label text-[10px]">Budget (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={selected.estimatedBudget}
                  onChange={(e) =>
                    patchDest(selected.id, { estimatedBudget: Number(e.target.value) || 0 })
                  }
                  className="field-input text-xs font-mono"
                />
              </div>
              <div>
                <label className="field-label text-[10px]">Priority</label>
                <select
                  value={selected.priority}
                  onChange={(e) =>
                    patchDest(selected.id, {
                      priority: e.target.value as 'high' | 'medium' | 'low',
                    })
                  }
                  className="field-input text-xs"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div>
                <label className="field-label text-[10px]">Target Year</label>
                <input
                  type="text"
                  value={selected.targetYear}
                  onChange={(e) => patchDest(selected.id, { targetYear: e.target.value })}
                  className="field-input text-xs"
                />
              </div>
            </div>

            <div>
              <label className="field-label">Travel Notes & Itinerary Ideas</label>
              <textarea
                rows={3}
                value={selected.notes}
                onChange={(e) => patchDest(selected.id, { notes: e.target.value })}
                className="field-input resize-none text-sm"
              />
            </div>

            <div>
              <label className="field-label">Personal Memories</label>
              <textarea
                rows={2}
                value={selected.memories}
                onChange={(e) => patchDest(selected.id, { memories: e.target.value })}
                placeholder="Write favorite moments after visiting..."
                className="field-input resize-none text-sm"
              />
            </div>

            <div className="pt-3 border-t divider-hairline space-y-2">
              <p className="field-label">Travel Checklist</p>
              {selected.checklist.map((item) => (
                <div key={item.id} className="flex items-center gap-2.5 text-sm">
                  <button
                    type="button"
                    onClick={() =>
                      patchDest(selected.id, {
                        checklist: selected.checklist.map((c) =>
                          c.id === item.id ? { ...c, completed: !c.completed } : c
                        ),
                      })
                    }
                    className={cn(
                      'w-4 h-4 rounded-[2px] border flex items-center justify-center shrink-0',
                      item.completed ? 'bg-olive border-olive text-white' : 'border-border-strong'
                    )}
                  >
                    {item.completed && <Check className="w-3 h-3" />}
                  </button>
                  <span className={cn('flex-1', item.completed && 'line-through text-subtle')}>
                    {item.title}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      patchDest(selected.id, {
                        checklist: selected.checklist.filter((c) => c.id !== item.id),
                      })
                    }
                    className="text-subtle hover:text-terracotta"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCheckItem.trim()) return;
                  patchDest(selected.id, {
                    checklist: [
                      ...selected.checklist,
                      { id: createId('tc'), title: newCheckItem.trim(), completed: false },
                    ],
                  });
                  setNewCheckItem('');
                }}
                className="flex gap-2 pt-1"
              >
                <input
                  type="text"
                  value={newCheckItem}
                  onChange={(e) => setNewCheckItem(e.target.value)}
                  placeholder="Add preparation item..."
                  className="field-input text-xs flex-1"
                />
                <button type="submit" className="btn-secondary text-[10px]">
                  Add
                </button>
              </form>
            </div>

            <div className="flex items-center justify-between pt-3 border-t divider-hairline">
              <button
                type="button"
                onClick={() => {
                  updateState((prev) => ({
                    ...prev,
                    destinations: prev.destinations.filter((d) => d.id !== selected.id),
                  }));
                  setSelectedId(null);
                  notify('Destination removed.', 'neutral');
                }}
                className="btn-ghost text-terracotta"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
              <button type="button" onClick={() => setSelectedId(null)} className="btn-primary">
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add Destination Modal */}
      <Modal
        open={addDestOpen}
        onClose={() => setAddDestOpen(false)}
        eyebrow="New Horizon"
        title="Add Destination"
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!destForm.name.trim()) return;
            updateState((prev) => ({
              ...prev,
              destinations: [
                ...prev.destinations,
                {
                  id: createId('dst'),
                  name: destForm.name.trim(),
                  region: destForm.region.trim() || destForm.country.trim(),
                  country: destForm.country.trim() || 'International',
                  image: destForm.image.trim() || '/images/travel.jpg',
                  estimatedBudget: Math.max(0, Number(destForm.estimatedBudget) || 0),
                  priority: 'medium',
                  status: 'Planned',
                  targetYear: destForm.targetYear,
                  notes: destForm.notes.trim(),
                  memories: '',
                  checklist: [],
                },
              ],
            }));
            setAddDestOpen(false);
            setDestForm({ name: '', region: '', country: '', estimatedBudget: '50000', targetYear: '2027', image: '/images/travel.jpg', notes: '' });
            notify('Destination added.', 'success');
          }}
          className="space-y-4"
        >
          <div>
            <label className="field-label">Destination Name</label>
            <input
              type="text"
              required
              value={destForm.name}
              onChange={(e) => setDestForm((f) => ({ ...f, name: e.target.value }))}
              className="field-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Country</label>
              <input
                type="text"
                value={destForm.country}
                onChange={(e) => setDestForm((f) => ({ ...f, country: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Region</label>
              <input
                type="text"
                value={destForm.region}
                onChange={(e) => setDestForm((f) => ({ ...f, region: e.target.value }))}
                className="field-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Est. Budget (₹)</label>
              <input
                type="number"
                value={destForm.estimatedBudget}
                onChange={(e) => setDestForm((f) => ({ ...f, estimatedBudget: e.target.value }))}
                className="field-input font-mono"
              />
            </div>
            <div>
              <label className="field-label">Target Year</label>
              <input
                type="text"
                value={destForm.targetYear}
                onChange={(e) => setDestForm((f) => ({ ...f, targetYear: e.target.value }))}
                className="field-input"
              />
            </div>
          </div>
          <div>
            <label className="field-label">Notes</label>
            <textarea
              rows={2}
              value={destForm.notes}
              onChange={(e) => setDestForm((f) => ({ ...f, notes: e.target.value }))}
              className="field-input resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setAddDestOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Add Destination
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Adventure Modal */}
      <Modal
        open={addAdvOpen}
        onClose={() => setAddAdvOpen(false)}
        eyebrow="Experience"
        title="Add Adventure"
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!advForm.title.trim()) return;
            updateState((prev) => ({
              ...prev,
              adventures: [
                ...prev.adventures,
                {
                  id: createId('adv'),
                  title: advForm.title.trim(),
                  location: advForm.location.trim() || 'TBD',
                  targetYear: advForm.targetYear,
                  status: 'Planned',
                  notes: advForm.notes.trim(),
                },
              ],
            }));
            setAddAdvOpen(false);
            setAdvForm({ title: '', location: '', targetYear: '2027', notes: '' });
            notify('Adventure added to wishlist.', 'success');
          }}
          className="space-y-4"
        >
          <div>
            <label className="field-label">Adventure Title</label>
            <input
              type="text"
              required
              value={advForm.title}
              onChange={(e) => setAdvForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Paragliding at Bir Billing"
              className="field-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Location</label>
              <input
                type="text"
                value={advForm.location}
                onChange={(e) => setAdvForm((f) => ({ ...f, location: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Target Year</label>
              <input
                type="text"
                value={advForm.targetYear}
                onChange={(e) => setAdvForm((f) => ({ ...f, targetYear: e.target.value }))}
                className="field-input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setAddAdvOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Add Adventure
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
