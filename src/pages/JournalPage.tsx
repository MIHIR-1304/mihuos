import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Trash2,
  Mail,
  Lock,
  BookOpen,
  X,
} from 'lucide-react';
import { useMihuos } from '../store/useMihuosStore';
import type { JournalEntry, JournalMood } from '../types';
import {
  SectionHeader,
  Modal,
  StatusPill,
  Reveal,
} from '../components/ui/Primitives';
import { cn, createId, formatFullDate, formatShortDate, getTodayISO } from '../lib/utils';

const MOODS: JournalMood[] = [
  'Calm',
  'Focused',
  'Grateful',
  'Energized',
  'Reflective',
  'Tired',
  'Challenged',
];

export const JournalPage: React.FC = () => {
  const { state, updateState, notify } = useMihuos();
  const todayISO = getTodayISO();

  const [tab, setTab] = useState<'diary' | 'letters' | 'notes'>('diary');
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [searchQuery, setSearchQuery] = useState('');
  const [gratitudeDraft, setGratitudeDraft] = useState('');
  const [achievementDraft, setAchievementDraft] = useState('');

  // Future letters
  const [selectedLetterId, setSelectedLetterId] = useState<string>(state.futureLetters[0]?.id ?? '');
  const [letterModalOpen, setLetterModalOpen] = useState(false);
  const [letterForm, setLetterForm] = useState({ title: '', openDate: '2027-12-31', body: '' });

  // Private notes
  const [selectedNoteId, setSelectedNoteId] = useState<string>(state.privateNotes[0]?.id ?? '');
  const [noteSearch, setNoteSearch] = useState('');
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteForm, setNoteForm] = useState({ title: '', category: 'Personal', body: '' });

  const currentEntry: JournalEntry = useMemo(() => {
    const existing = state.journalEntries.find((e) => e.date === selectedDate);
    if (existing) return existing;
    return {
      id: `draft_${selectedDate}`,
      date: selectedDate,
      mood: 'Calm',
      title: '',
      diary: '',
      gratitude: [],
      achievements: [],
      challenges: '',
      reflection: '',
    };
  }, [state.journalEntries, selectedDate]);

  const upsertEntry = (patch: Partial<JournalEntry>) => {
    updateState((prev) => {
      const idx = prev.journalEntries.findIndex((e) => e.date === selectedDate);
      if (idx === -1) {
        const created: JournalEntry = {
          ...currentEntry,
          ...patch,
          id: createId('jrn'),
          date: selectedDate,
        };
        return {
          ...prev,
          journalEntries: [created, ...prev.journalEntries].sort((a, b) =>
            b.date.localeCompare(a.date)
          ),
        };
      }
      const next = prev.journalEntries.slice();
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, journalEntries: next };
    });
  };

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = state.journalEntries.slice().sort((a, b) => b.date.localeCompare(a.date));
    if (!q) return sorted;
    return sorted.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.diary.toLowerCase().includes(q) ||
        e.reflection.toLowerCase().includes(q) ||
        e.challenges.toLowerCase().includes(q) ||
        e.date.includes(q)
    );
  }, [state.journalEntries, searchQuery]);

  const activeLetter = state.futureLetters.find((l) => l.id === selectedLetterId) ?? state.futureLetters[0] ?? null;
  const filteredNotes = state.privateNotes.filter((n) => {
    const q = noteSearch.trim().toLowerCase();
    if (!q) return true;
    return n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q) || n.category.toLowerCase().includes(q);
  });
  const activeNote = state.privateNotes.find((n) => n.id === selectedNoteId) ?? filteredNotes[0] ?? null;

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Quiet Reflection"
        title="Personal Journal"
        subtitle="An unhurried parchment desk for daily clarity, gratitude, honest challenges, future letters, and private notes."
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b divider-hairline pb-4">
        {(
          [
            { id: 'diary', label: 'Daily Diary', icon: BookOpen },
            { id: 'letters', label: 'Future Letters', icon: Mail },
            { id: 'notes', label: 'Private Notes', icon: Lock },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-[0.14em] rounded-[2px] border transition-colors',
                tab === t.id
                  ? 'bg-espresso text-ivory border-espresso'
                  : 'border-hairline text-warm-grey hover:border-border-strong'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* DAILY DIARY */}
      {tab === 'diary' && (
        <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Navigator */}
          <div className="lg:col-span-4 space-y-4">
            <div className="editorial-card p-5 space-y-3">
              <label className="field-label">Jump to Date</label>
              <input
                type="date"
                value={selectedDate}
                max={todayISO}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="field-input font-mono text-sm"
              />
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-subtle absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search journal entries..."
                  className="field-input pl-9 text-xs"
                />
              </div>
            </div>

            <div className="editorial-card p-4 space-y-2 max-h-[460px] overflow-y-auto">
              <p className="eyebrow px-1 mb-1">Archive ({filteredEntries.length})</p>
              {filteredEntries.length === 0 ? (
                <p className="text-xs text-subtle italic px-1 py-4">
                  Begin writing on the right — entries save automatically.
                </p>
              ) : (
                filteredEntries.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => setSelectedDate(e.date)}
                    className={cn(
                      'w-full text-left p-3 rounded-[2px] border transition-colors',
                      selectedDate === e.date
                        ? 'bg-cream border-espresso'
                        : 'bg-elevated border-hairline hover:border-border-strong'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-warm-grey">
                        {formatShortDate(e.date)}
                      </span>
                      <StatusPill tone="neutral" className="py-0 px-1.5 text-[9px]">
                        {e.mood}
                      </StatusPill>
                    </div>
                    <p className="font-serif text-lg text-charcoal truncate mt-1">
                      {e.title || 'Untitled Reflection'}
                    </p>
                    <p className="text-xs text-subtle line-clamp-1 mt-0.5">
                      {e.diary || e.reflection || '—'}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Right Parchment Canvas */}
          <div className="lg:col-span-8 editorial-card p-6 sm:p-8 space-y-6 bg-elevated">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b divider-hairline">
              <div>
                <p className="eyebrow mb-1">{formatFullDate(selectedDate)}</p>
                <input
                  type="text"
                  value={currentEntry.title}
                  onChange={(e) => upsertEntry({ title: e.target.value })}
                  placeholder="Give today a quiet chapter title..."
                  className="font-serif text-3xl sm:text-4xl font-medium bg-transparent border-0 outline-none text-charcoal placeholder:text-subtle/70 w-full"
                />
              </div>
              {state.journalEntries.some((e) => e.date === selectedDate) && (
                <button
                  type="button"
                  onClick={() => {
                    updateState((prev) => ({
                      ...prev,
                      journalEntries: prev.journalEntries.filter((e) => e.date !== selectedDate),
                    }));
                    notify('Entry deleted.', 'neutral');
                  }}
                  className="btn-ghost text-terracotta shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
            </div>

            {/* Mood Selector */}
            <div>
              <p className="field-label">Mood & State</p>
              <div className="flex flex-wrap gap-1.5">
                {MOODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => upsertEntry({ mood: m })}
                    className={cn(
                      'px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] rounded-[2px] border transition-colors',
                      currentEntry.mood === m
                        ? 'bg-espresso text-ivory border-espresso'
                        : 'bg-surface border-hairline text-warm-grey hover:border-border-strong'
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Main Diary */}
            <div>
              <label className="field-label">Daily Diary</label>
              <textarea
                rows={6}
                value={currentEntry.diary}
                onChange={(e) => upsertEntry({ diary: e.target.value })}
                placeholder="Write freely about how your day unfolded..."
                className="field-input bg-surface font-serif text-lg leading-relaxed resize-y"
              />
            </div>

            {/* Gratitude & Achievements */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <p className="field-label">Gratitude</p>
                {currentEntry.gratitude.map((g, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 px-3 py-1.5 bg-surface border border-hairline rounded-[2px] text-xs">
                    <span>{g}</span>
                    <button
                      type="button"
                      onClick={() =>
                        upsertEntry({
                          gratitude: currentEntry.gratitude.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-subtle hover:text-terracotta"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!gratitudeDraft.trim()) return;
                    upsertEntry({ gratitude: [...currentEntry.gratitude, gratitudeDraft.trim()] });
                    setGratitudeDraft('');
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    type="text"
                    value={gratitudeDraft}
                    onChange={(e) => setGratitudeDraft(e.target.value)}
                    placeholder="I am grateful for..."
                    className="field-input text-xs py-1.5 flex-1"
                  />
                  <button type="submit" className="btn-secondary py-1.5 px-2.5 text-[10px]">
                    Add
                  </button>
                </form>
              </div>

              <div className="space-y-2">
                <p className="field-label">Daily Achievements</p>
                {currentEntry.achievements.map((a, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2 px-3 py-1.5 bg-surface border border-hairline rounded-[2px] text-xs">
                    <span>{a}</span>
                    <button
                      type="button"
                      onClick={() =>
                        upsertEntry({
                          achievements: currentEntry.achievements.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-subtle hover:text-terracotta"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!achievementDraft.trim()) return;
                    upsertEntry({
                      achievements: [...currentEntry.achievements, achievementDraft.trim()],
                    });
                    setAchievementDraft('');
                  }}
                  className="flex gap-1.5"
                >
                  <input
                    type="text"
                    value={achievementDraft}
                    onChange={(e) => setAchievementDraft(e.target.value)}
                    placeholder="Today I moved forward on..."
                    className="field-input text-xs py-1.5 flex-1"
                  />
                  <button type="submit" className="btn-secondary py-1.5 px-2.5 text-[10px]">
                    Add
                  </button>
                </form>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="field-label">Challenges & Friction</label>
                <textarea
                  rows={3}
                  value={currentEntry.challenges}
                  onChange={(e) => upsertEntry({ challenges: e.target.value })}
                  placeholder="Where did resistance show up?"
                  className="field-input bg-surface text-sm resize-none"
                />
              </div>
              <div>
                <label className="field-label">Evening Reflection</label>
                <textarea
                  rows={3}
                  value={currentEntry.reflection}
                  onChange={(e) => upsertEntry({ reflection: e.target.value })}
                  placeholder="One lesson to carry into tomorrow..."
                  className="field-input bg-surface text-sm resize-none"
                />
              </div>
            </div>
          </div>
        </Reveal>
      )}

      {/* FUTURE LETTERS */}
      {tab === 'letters' && (
        <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-3">
            <button type="button" onClick={() => setLetterModalOpen(true)} className="btn-primary w-full">
              <Plus className="w-3.5 h-3.5" />
              Write Future Letter
            </button>
            <div className="space-y-2">
              {state.futureLetters.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setSelectedLetterId(l.id)}
                  className={cn(
                    'w-full text-left editorial-card p-4',
                    activeLetter?.id === l.id && 'border-espresso bg-cream/50'
                  )}
                >
                  <p className="font-serif text-xl text-charcoal">{l.title}</p>
                  <p className="text-[11px] font-mono text-subtle mt-1">
                    Open on {formatShortDate(l.openDate)}
                  </p>
                </button>
              ))}
            </div>
          </div>
          <div className="lg:col-span-8">
            {activeLetter && (
              <div className="editorial-card p-6 sm:p-8 bg-elevated space-y-4">
                <div className="flex items-start justify-between gap-4 border-b divider-hairline pb-4">
                  <div>
                    <p className="eyebrow">
                      Written {formatShortDate(activeLetter.writtenDate)} · Open {formatShortDate(activeLetter.openDate)}
                    </p>
                    <input
                      type="text"
                      value={activeLetter.title}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          futureLetters: prev.futureLetters.map((l) =>
                            l.id === activeLetter.id ? { ...l, title: e.target.value } : l
                          ),
                        }))
                      }
                      className="font-serif text-3xl font-medium bg-transparent outline-none text-charcoal w-full mt-1"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateState((prev) => ({
                        ...prev,
                        futureLetters: prev.futureLetters.filter((l) => l.id !== activeLetter.id),
                      }));
                      notify('Letter removed.', 'neutral');
                    }}
                    className="btn-ghost text-terracotta"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  rows={12}
                  value={activeLetter.body}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      futureLetters: prev.futureLetters.map((l) =>
                        l.id === activeLetter.id ? { ...l, body: e.target.value } : l
                      ),
                    }))
                  }
                  className="field-input bg-surface font-serif text-lg leading-relaxed resize-y"
                />
              </div>
            )}
          </div>
        </Reveal>
      )}

      {/* PRIVATE NOTES */}
      {tab === 'notes' && (
        <Reveal className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-3">
            <button type="button" onClick={() => setNoteModalOpen(true)} className="btn-primary w-full">
              <Plus className="w-3.5 h-3.5" />
              New Private Note
            </button>
            <input
              type="text"
              value={noteSearch}
              onChange={(e) => setNoteSearch(e.target.value)}
              placeholder="Search notes..."
              className="field-input text-xs"
            />
            <div className="space-y-2">
              {filteredNotes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedNoteId(n.id)}
                  className={cn(
                    'w-full text-left editorial-card p-4',
                    activeNote?.id === n.id && 'border-espresso bg-cream/50'
                  )}
                >
                  <p className="text-[10px] uppercase tracking-[0.14em] text-olive">{n.category}</p>
                  <p className="font-serif text-xl text-charcoal mt-0.5">{n.title}</p>
                  <p className="text-[10px] font-mono text-subtle mt-1">
                    Updated {formatShortDate(n.updatedAt)}
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8">
            {activeNote && (
              <div className="editorial-card p-6 sm:p-8 bg-elevated space-y-4">
                <div className="flex items-start justify-between gap-4 border-b divider-hairline pb-4">
                  <div className="flex-1">
                    <p className="eyebrow">{activeNote.category} · Private Browser Storage</p>
                    <input
                      type="text"
                      value={activeNote.title}
                      onChange={(e) =>
                        updateState((prev) => ({
                          ...prev,
                          privateNotes: prev.privateNotes.map((n) =>
                            n.id === activeNote.id
                              ? { ...n, title: e.target.value, updatedAt: todayISO }
                              : n
                          ),
                        }))
                      }
                      className="font-serif text-3xl font-medium bg-transparent outline-none text-charcoal w-full mt-1"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      updateState((prev) => ({
                        ...prev,
                        privateNotes: prev.privateNotes.filter((n) => n.id !== activeNote.id),
                      }));
                      notify('Note deleted.', 'neutral');
                    }}
                    className="btn-ghost text-terracotta"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  rows={12}
                  value={activeNote.body}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      privateNotes: prev.privateNotes.map((n) =>
                        n.id === activeNote.id
                          ? { ...n, body: e.target.value, updatedAt: todayISO }
                          : n
                      ),
                    }))
                  }
                  className="field-input bg-surface text-sm leading-relaxed resize-y"
                />
              </div>
            )}
          </div>
        </Reveal>
      )}

      {/* New Letter Modal */}
      <Modal
        open={letterModalOpen}
        onClose={() => setLetterModalOpen(false)}
        eyebrow="Time Capsule"
        title="Write to Future Mihir"
        maxWidthClass="max-w-lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!letterForm.title.trim()) return;
            const created = {
              id: createId('fl'),
              title: letterForm.title.trim(),
              writtenDate: todayISO,
              openDate: letterForm.openDate,
              body: letterForm.body,
            };
            updateState((prev) => ({ ...prev, futureLetters: [created, ...prev.futureLetters] }));
            setSelectedLetterId(created.id);
            setLetterModalOpen(false);
            setLetterForm({ title: '', openDate: '2027-12-31', body: '' });
            notify('Future letter saved.', 'success');
          }}
          className="space-y-4"
        >
          <div>
            <label className="field-label">Title</label>
            <input
              type="text"
              required
              value={letterForm.title}
              onChange={(e) => setLetterForm((f) => ({ ...f, title: e.target.value }))}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Open Date</label>
            <input
              type="date"
              value={letterForm.openDate}
              onChange={(e) => setLetterForm((f) => ({ ...f, openDate: e.target.value }))}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Message</label>
            <textarea
              rows={5}
              value={letterForm.body}
              onChange={(e) => setLetterForm((f) => ({ ...f, body: e.target.value }))}
              className="field-input resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setLetterModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Seal Letter
            </button>
          </div>
        </form>
      </Modal>

      {/* New Private Note Modal */}
      <Modal
        open={noteModalOpen}
        onClose={() => setNoteModalOpen(false)}
        eyebrow="Personal Scratchpad"
        title="New Private Note"
        maxWidthClass="max-w-lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!noteForm.title.trim()) return;
            const created = {
              id: createId('pn'),
              title: noteForm.title.trim(),
              category: noteForm.category.trim() || 'Personal',
              updatedAt: todayISO,
              body: noteForm.body,
            };
            updateState((prev) => ({ ...prev, privateNotes: [created, ...prev.privateNotes] }));
            setSelectedNoteId(created.id);
            setNoteModalOpen(false);
            setNoteForm({ title: '', category: 'Personal', body: '' });
            notify('Private note created.', 'success');
          }}
          className="space-y-4"
        >
          <div>
            <label className="field-label">Title</label>
            <input
              type="text"
              required
              value={noteForm.title}
              onChange={(e) => setNoteForm((f) => ({ ...f, title: e.target.value }))}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Category</label>
            <input
              type="text"
              value={noteForm.category}
              onChange={(e) => setNoteForm((f) => ({ ...f, category: e.target.value }))}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Content</label>
            <textarea
              rows={5}
              value={noteForm.body}
              onChange={(e) => setNoteForm((f) => ({ ...f, body: e.target.value }))}
              className="field-input resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t divider-hairline">
            <button type="button" onClick={() => setNoteModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Note
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
