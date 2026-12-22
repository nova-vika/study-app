import React, { useEffect, useMemo, useState } from 'react';
import { Layers, Plus, RotateCcw, CheckCircle2, X, Trash2, Sparkles, Loader2 } from 'lucide-react';
import { AppState, Flashcard } from '../types';
import { THEORY_COURSES, getCourseById } from '../data/syllabus';
import { SEED_FLASHCARDS } from '../data/flashcards';
import { getTodayISO } from '../utils/storage';
import { aiGenerateFlashcards } from '../utils/aiGenerators';

interface FlashcardsViewProps {
  state: AppState;
  onReviewCard: (cardId: string, quality: 0 | 1 | 2 | 3) => void;
  onCreateCard: (card: Omit<Flashcard, 'id'>) => void;
  onAddManyCards: (cards: Omit<Flashcard, 'id'>[]) => void;
  onDeleteCustomCard: (cardId: string) => void;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  state,
  onReviewCard,
  onCreateCard,
  onAddManyCards,
  onDeleteCustomCard,
}) => {
  const [filterCourse, setFilterCourse] = useState<string>('all');
  const [dueOnly, setDueOnly] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [index, setIndex] = useState(0);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiCourse, setAiCourse] = useState('it2413');
  const [aiCount, setAiCount] = useState(5);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiToast, setAiToast] = useState('');

  // Add card form
  const [newCourse, setNewCourse] = useState('it2413');
  const [newUnit, setNewUnit] = useState(1);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newTag, setNewTag] = useState<Flashcard['difficultyTag']>('Core');

  const today = getTodayISO();
  const allCards = useMemo(
    () => [...state.customCards, ...SEED_FLASHCARDS],
    [state.customCards]
  );

  const deck = useMemo(() => {
    return allCards.filter((card) => {
      if (filterCourse !== 'all' && card.courseId !== filterCourse) return false;
      if (dueOnly) {
        const srs = state.cardSRS[card.id];
        if (srs && srs.nextDue > today) return false;
      }
      return true;
    });
  }, [allCards, filterCourse, dueOnly, state.cardSRS, today]);

  const currentCard = deck[index % Math.max(1, deck.length)];
  const currentCourse = currentCard ? getCourseById(currentCard.courseId) : undefined;
  const totalDue = useMemo(
    () =>
      allCards.filter((c) => {
        const srs = state.cardSRS[c.id];
        return !srs || srs.nextDue <= today;
      }).length,
    [allCards, state.cardSRS, today]
  );

  const handleRate = (q: 0 | 1 | 2 | 3) => {
    if (!currentCard) return;
    onReviewCard(currentCard.id, q);
    setFlipped(false);
    if (!dueOnly) {
      setIndex((i) => (i + 1) % Math.max(1, deck.length));
    } else {
      setIndex(0);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showAddModal) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' && currentCard) {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && currentCard) {
        if (e.key === '1') handleRate(0);
        if (e.key === '2') handleRate(1);
        if (e.key === '3') handleRate(2);
        if (e.key === '4') handleRate(3);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    onCreateCard({
      courseId: newCourse,
      unitNumber: newUnit,
      front: newFront.trim(),
      back: newBack.trim(),
      difficultyTag: newTag,
      isCustom: true,
    });
    setNewFront('');
    setNewBack('');
    setShowAddModal(false);
  };

  const handleAiGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim() || aiLoading) return;
    setAiLoading(true);
    try {
      const res = await aiGenerateFlashcards({
        topicOrNotes: aiInput.trim(),
        courseId: aiCourse,
        unitNumber: 1,
        count: aiCount,
        apiKey: state.settings.geminiApiKey,
        model: state.settings.geminiModel,
      });
      onAddManyCards(res.cards);
      setFilterCourse(aiCourse);
      setIndex(0);
      setFlipped(false);
      setAiInput('');
      setShowAiPanel(false);
      setAiToast(
        `Added ${res.cards.length} flashcards (${res.source === 'gemini' ? 'Gemini AI' : 'Smart Generator'})!`
      );
      setTimeout(() => setAiToast(''), 3000);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
            Flashcard Generator
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            SM-2 spaced repetition deck + unlimited AI card generator. Press <kbd className="rounded border border-[var(--border-subtle)] px-1 font-mono-num text-xs">Space</kbd> to flip, <kbd className="rounded border border-[var(--border-subtle)] px-1 font-mono-num text-xs">1–4</kbd> to rate.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowAiPanel((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-card-hover)] cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Generate
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg btn-primary px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            New Card
          </button>
        </div>
      </div>

      {aiToast && (
        <div className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-emerald)]/15 border border-[var(--accent-emerald)]/30 px-3 py-1.5 text-xs font-medium text-[var(--accent-emerald)] animate-pop-in">
          <CheckCircle2 className="h-3.5 w-3.5" /> {aiToast}
        </div>
      )}

      {showAiPanel && (
        <form onSubmit={handleAiGenerate} className="bento-card p-4 space-y-3 animate-pop-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              Paste any topic, bullet points, or lecture notes to generate flashcards
            </span>
            <div className="flex items-center gap-2">
              <select
                value={aiCourse}
                onChange={(e) => setAiCourse(e.target.value)}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1 text-xs text-[var(--text-primary)] outline-none"
              >
                {THEORY_COURSES.map((c) => (
                  <option key={c.id} value={c.id}>{c.code}</option>
                ))}
              </select>
              <select
                value={aiCount}
                onChange={(e) => setAiCount(Number(e.target.value))}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none"
              >
                {[3, 5, 8, 12].map((n) => (
                  <option key={n} value={n}>{n} cards</option>
                ))}
              </select>
            </div>
          </div>
          <textarea
            value={aiInput}
            onChange={(e) => setAiInput(e.target.value)}
            rows={3}
            placeholder="e.g., Banker's Algorithm, Deadlock prevention, or paste 'Term: Definition' lines…"
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] p-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAiPanel(false)}
              className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={aiLoading || !aiInput.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg btn-primary px-4 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
            >
              {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Generate Flashcards
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="bento-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => {
              setFilterCourse('all');
              setIndex(0);
              setFlipped(false);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              filterCourse === 'all'
                ? 'bg-[var(--accent-primary)] text-white'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            All ({allCards.length})
          </button>
          {THEORY_COURSES.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setFilterCourse(c.id);
                setIndex(0);
                setFlipped(false);
              }}
              className={`rounded-lg px-2.5 py-1.5 font-mono-num text-xs font-semibold transition cursor-pointer ${
                filterCourse === c.id
                  ? 'text-white'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              style={filterCourse === c.id ? { backgroundColor: c.color } : undefined}
            >
              {c.code}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setDueOnly((v) => !v);
              setIndex(0);
              setFlipped(false);
            }}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              dueOnly
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-400'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            {dueOnly ? `Due Today (${deck.length}/${totalDue})` : `Browsing All (${deck.length})`}
          </button>
        </div>
      </div>

      {/* Flashcard Stage */}
      {!currentCard ? (
        <div className="bento-card flex flex-col items-center justify-center py-16 px-6 text-center">
          <CheckCircle2 className="h-12 w-12 text-emerald-400 mb-3" />
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Queue cleared! You crushed it!
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            All due cards in this filter are scheduled for future active recall.
          </p>
          <button
            onClick={() => {
              setDueOnly(false);
              setIndex(0);
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Practice All Cards Anyway
          </button>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl space-y-4">
          {/* Card Progress Bar */}
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" />
              Card {(index % deck.length) + 1} of {deck.length}
            </span>
            <div className="flex items-center gap-2">
              {currentCard.isCustom && (
                <button
                  onClick={() => onDeleteCustomCard(currentCard.id)}
                  className="inline-flex items-center gap-1 text-rose-400 hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" /> Delete custom
                </button>
              )}
              <span className="font-mono-num">
                Total reviewed today: {state.dailyLogs[today]?.cardsReviewed || 0}
              </span>
            </div>
          </div>

          {/* 3D Flip Card */}
          <div
            className="perspective-1200 cursor-pointer"
            onClick={() => setFlipped((f) => !f)}
          >
            <div
              className={`relative min-h-[300px] w-full transition-transform duration-500 transform-style-3d ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front */}
              <div className="bento-card absolute inset-0 flex flex-col justify-between p-6 sm:p-8 backface-hidden">
                <div className="flex items-center justify-between">
                  <span
                    className="rounded-lg px-2.5 py-1 font-mono-num text-xs font-bold"
                    style={{
                      backgroundColor: currentCourse?.accentBg || 'var(--accent-primary-soft)',
                      color: currentCourse?.color || 'var(--accent-primary)',
                    }}
                  >
                    {currentCourse?.code} • Unit {currentCard.unitNumber}
                  </span>
                  <span className="rounded-full border border-[var(--border-subtle)] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                    {currentCard.difficultyTag}
                  </span>
                </div>

                <div className="my-6 text-center">
                  <p className="font-display text-xl sm:text-2xl font-bold leading-snug text-[var(--text-primary)]">
                    {currentCard.front}
                  </p>
                </div>

                <p className="text-center text-xs text-[var(--text-muted)]">
                  Click card or press <kbd className="rounded border border-[var(--border-subtle)] px-1 font-mono-num">Space</kbd> to reveal answer
                </p>
              </div>

              {/* Back */}
              <div className="bento-card absolute inset-0 flex flex-col justify-between border-indigo-500/35 p-6 sm:p-8 backface-hidden rotate-y-180">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    Answer
                  </span>
                  <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                    {currentCourse?.code} • U{currentCard.unitNumber}
                  </span>
                </div>

                <div className="my-4 whitespace-pre-line text-sm sm:text-base leading-relaxed text-[var(--text-primary)]">
                  {currentCard.back.replace(/\*\*/g, '')}
                </div>

                <p className="text-center text-xs text-[var(--text-muted)]">
                  How well did you recall this? Rate below to schedule next review.
                </p>
              </div>
            </div>
          </div>

          {/* SM-2 Rating Buttons */}
          {flipped ? (
            <div className="grid grid-cols-4 gap-2.5">
              <button
                onClick={() => handleRate(0)}
                className="rounded-xl border border-rose-500/30 bg-rose-500/15 py-3 text-center transition hover:bg-rose-500/25 cursor-pointer"
              >
                <div className="text-xs font-bold text-rose-400">1 • Again</div>
                <div className="mt-0.5 font-mono-num text-[10px] text-[var(--text-muted)]">1 day</div>
              </button>
              <button
                onClick={() => handleRate(1)}
                className="rounded-xl border border-amber-500/30 bg-amber-500/15 py-3 text-center transition hover:bg-amber-500/25 cursor-pointer"
              >
                <div className="text-xs font-bold text-amber-400">2 • Hard</div>
                <div className="mt-0.5 font-mono-num text-[10px] text-[var(--text-muted)]">Soon</div>
              </button>
              <button
                onClick={() => handleRate(2)}
                className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 py-3 text-center transition hover:bg-emerald-500/25 cursor-pointer"
              >
                <div className="text-xs font-bold text-emerald-400">3 • Good</div>
                <div className="mt-0.5 font-mono-num text-[10px] text-[var(--text-muted)]">Optimal</div>
              </button>
              <button
                onClick={() => handleRate(3)}
                className="rounded-xl border border-cyan-500/30 bg-cyan-500/15 py-3 text-center transition hover:bg-cyan-500/25 cursor-pointer"
              >
                <div className="text-xs font-bold text-cyan-400">4 • Easy</div>
                <div className="mt-0.5 font-mono-num text-[10px] text-[var(--text-muted)]">Later</div>
              </button>
            </div>
          ) : (
            <button
              onClick={() => setFlipped(true)}
              className="w-full rounded-md btn-primary py-2.5 text-sm font-medium cursor-pointer"
            >
              Show Answer
            </button>
          )}
        </div>
      )}

      {/* Create Card Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setShowAddModal(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAddSubmit}
            className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-5 shadow-2xl space-y-3 animate-fade-up"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                Create Custom Flashcard
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select
                value={newCourse}
                onChange={(e) => setNewCourse(e.target.value)}
                className="col-span-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
              >
                {THEORY_COURSES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} {c.shortTitle}
                  </option>
                ))}
              </select>
              <select
                value={newUnit}
                onChange={(e) => setNewUnit(Number(e.target.value))}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-xs text-[var(--text-primary)] outline-none"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    Unit {n}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)]">Question (Front)</label>
              <textarea
                value={newFront}
                onChange={(e) => setNewFront(e.target.value)}
                rows={2}
                required
                placeholder="e.g., What is Belady's Anomaly?"
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-indigo-400"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[var(--text-secondary)]">Answer (Back)</label>
              <textarea
                value={newBack}
                onChange={(e) => setNewBack(e.target.value)}
                rows={3}
                required
                placeholder="Short, crisp exam-ready answer..."
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-indigo-400"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <select
                value={newTag}
                onChange={(e) => setNewTag(e.target.value as Flashcard['difficultyTag'])}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] outline-none"
              >
                {['2-Mark', 'Core', 'Formula', 'Code', '13-Mark'].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="rounded-xl bg-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600 cursor-pointer"
              >
                Add to Deck
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
