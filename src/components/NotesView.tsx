import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pin,
  Trash2,
  Sparkles,
  Layers,
  Network,
  Eye,
  Edit3,
  Columns2,
  Loader2,
} from 'lucide-react';
import { AppState, Flashcard, NoteDoc } from '../types';
import { THEORY_COURSES, getCourseById } from '../data/syllabus';
import { aiGenerateFlashcards, aiSummarizeNote } from '../utils/aiGenerators';
import { MarkdownText } from './MarkdownText';

interface NotesViewProps {
  state: AppState;
  onSaveNotes: (notes: NoteDoc[]) => void;
  onAddFlashcards: (cards: Omit<Flashcard, 'id'>[]) => void;
  onGenerateMindMapFromTopic: (topic: string, courseId?: string) => void;
}

export const NotesView: React.FC<NotesViewProps> = ({
  state,
  onSaveNotes,
  onAddFlashcards,
  onGenerateMindMapFromTopic,
}) => {
  const [selectedId, setSelectedId] = useState<string>(state.notes[0]?.id || '');
  const [search, setSearch] = useState('');
  const [filterCourse, setFilterCourse] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'edit' | 'split' | 'preview'>('split');
  const [aiBusy, setAiBusy] = useState<string>('');
  const [toast, setToast] = useState('');

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  };

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.notes]
      .filter((n) => {
        if (filterCourse !== 'all' && n.courseId !== filterCourse) return false;
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.updatedAt - a.updatedAt);
  }, [state.notes, search, filterCourse]);

  const activeNote =
    state.notes.find((n) => n.id === selectedId) || filteredNotes[0] || state.notes[0];

  const createNote = () => {
    const note: NoteDoc = {
      id: `note-${Date.now()}`,
      title: 'Untitled Note',
      courseId: filterCourse !== 'all' ? filterCourse : 'it2413',
      tags: [],
      content: '## Key Points\n- \n',
      updatedAt: Date.now(),
    };
    onSaveNotes([note, ...state.notes]);
    setSelectedId(note.id);
    setViewMode('edit');
  };

  const updateNote = (id: string, partial: Partial<NoteDoc>) => {
    onSaveNotes(
      state.notes.map((n) => (n.id === id ? { ...n, ...partial, updatedAt: Date.now() } : n))
    );
  };

  const deleteNote = (id: string) => {
    const next = state.notes.filter((n) => n.id !== id);
    onSaveNotes(next);
    if (selectedId === id) setSelectedId(next[0]?.id || '');
  };

  const handleSummarize = async () => {
    if (!activeNote || aiBusy) return;
    setAiBusy('sum');
    try {
      const summary = await aiSummarizeNote({
        title: activeNote.title,
        content: activeNote.content,
        apiKey: state.settings.geminiApiKey,
        model: state.settings.geminiModel,
      });
      updateNote(activeNote.id, {
        content: `${activeNote.content.trim()}\n\n---\n${summary}`,
      });
      flash('AI summary appended!');
    } finally {
      setAiBusy('');
    }
  };

  const handleMakeCards = async () => {
    if (!activeNote || aiBusy) return;
    setAiBusy('cards');
    try {
      const res = await aiGenerateFlashcards({
        topicOrNotes: activeNote.content || activeNote.title,
        courseId: activeNote.courseId === 'general' ? 'it2413' : activeNote.courseId,
        unitNumber: 1,
        count: 4,
        apiKey: state.settings.geminiApiKey,
        model: state.settings.geminiModel,
      });
      onAddFlashcards(res.cards);
      flash(`Added ${res.cards.length} flashcards!`);
    } finally {
      setAiBusy('');
    }
  };

  const wordCount = activeNote
    ? activeNote.content.trim().split(/\s+/).filter(Boolean).length
    : 0;

  return (
    <div className="flex h-[calc(100vh-5.5rem)] lg:h-[calc(100vh-2.75rem)] flex-col gap-3 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            Notes
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Markdown study notebook with one-click AI summary, flashcards, and mind maps.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {toast && (
            <span className="rounded-md bg-[var(--accent-emerald)]/15 px-2.5 py-1 text-xs font-medium text-[var(--accent-emerald)] animate-pop-in">
              {toast}
            </span>
          )}
          <button
            onClick={createNote}
            className="inline-flex items-center gap-1.5 rounded-lg btn-primary px-3.5 py-2 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> New Note
          </button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0 flex-col gap-3 md:flex-row">
        {/* Notes Sidebar */}
        <div className="bento-card flex w-full md:w-64 shrink-0 flex-col p-3 overflow-hidden">
          <div className="relative mb-2">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes…"
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] pl-8 pr-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <select
            value={filterCourse}
            onChange={(e) => setFilterCourse(e.target.value)}
            className="mb-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] outline-none"
          >
            <option value="all">All Subjects ({state.notes.length})</option>
            <option value="general">General</option>
            {THEORY_COURSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.shortTitle}
              </option>
            ))}
          </select>

          <div className="flex-1 space-y-1 overflow-y-auto pr-0.5 max-h-40 md:max-h-none">
            {filteredNotes.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--text-muted)]">No matching notes.</div>
            ) : (
              filteredNotes.map((n) => {
                const isSel = n.id === activeNote?.id;
                const c = getCourseById(n.courseId);
                return (
                  <button
                    key={n.id}
                    onClick={() => setSelectedId(n.id)}
                    className={`w-full rounded-lg border px-3 py-2 text-left transition cursor-pointer ${
                      isSel
                        ? 'border-[var(--accent-primary)]/50 bg-[var(--accent-primary-soft)]'
                        : 'border-transparent hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {n.title || 'Untitled'}
                      </span>
                      {n.pinned && <Pin className="h-3 w-3 shrink-0 text-[var(--accent-primary)]" />}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                      <span className="font-mono-num">{c ? c.code : 'GEN'}</span>
                      <span>·</span>
                      <span>{new Date(n.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Active Note Editor */}
        {!activeNote ? (
          <div className="bento-card flex flex-1 items-center justify-center p-8 text-xs text-[var(--text-muted)]">
            Create your first note to get started.
          </div>
        ) : (
          <div className="bento-card flex flex-1 min-h-0 flex-col overflow-hidden">
            {/* Note Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-2.5 shrink-0">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <input
                  value={activeNote.title}
                  onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
                  className="min-w-0 flex-1 bg-transparent font-display text-base font-semibold text-[var(--text-primary)] outline-none"
                />
                <select
                  value={activeNote.courseId}
                  onChange={(e) => updateNote(activeNote.id, { courseId: e.target.value })}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-1 text-[11px] text-[var(--text-secondary)] outline-none"
                >
                  <option value="general">General</option>
                  {THEORY_COURSES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={handleSummarize}
                  disabled={!!aiBusy}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer disabled:opacity-50"
                >
                  {aiBusy === 'sum' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                  Summarize
                </button>
                <button
                  onClick={handleMakeCards}
                  disabled={!!aiBusy}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer disabled:opacity-50"
                >
                  {aiBusy === 'cards' ? <Loader2 className="h-3 w-3 animate-spin" /> : <Layers className="h-3 w-3" />}
                  Cards
                </button>
                <button
                  onClick={() =>
                    onGenerateMindMapFromTopic(
                      activeNote.title,
                      activeNote.courseId === 'general' ? undefined : activeNote.courseId
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  <Network className="h-3 w-3" /> Map
                </button>

                <div className="flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] p-0.5">
                  <button
                    onClick={() => setViewMode('edit')}
                    title="Edit"
                    className={`rounded p-1 cursor-pointer ${viewMode === 'edit' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
                  >
                    <Edit3 className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => setViewMode('split')}
                    title="Split"
                    className={`rounded p-1 cursor-pointer ${viewMode === 'split' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
                  >
                    <Columns2 className="h-3 w-3" />
                  </button>
                  <button
                    onClick={() => setViewMode('preview')}
                    title="Preview"
                    className={`rounded p-1 cursor-pointer ${viewMode === 'preview' ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-muted)]'}`}
                  >
                    <Eye className="h-3 w-3" />
                  </button>
                </div>

                <button
                  onClick={() => updateNote(activeNote.id, { pinned: !activeNote.pinned })}
                  className={`rounded-md border border-[var(--border-subtle)] p-1.5 cursor-pointer ${
                    activeNote.pinned ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                  }`}
                  title="Pin note"
                >
                  <Pin className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => deleteNote(activeNote.id)}
                  className="rounded-md border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:text-[var(--accent-rose)] cursor-pointer"
                  title="Delete note"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Editor / Preview Panes */}
            <div className="flex flex-1 min-h-0 overflow-hidden">
              {(viewMode === 'edit' || viewMode === 'split') && (
                <textarea
                  value={activeNote.content}
                  onChange={(e) => updateNote(activeNote.id, { content: e.target.value })}
                  placeholder="Write Markdown notes here (`## heading`, `- bullet`, `**bold**`, `` `code` ``)…"
                  className={`h-full resize-none bg-[var(--bg-input)] p-4 font-mono-num text-xs leading-relaxed text-[var(--text-primary)] outline-none ${
                    viewMode === 'split' ? 'w-1/2 border-r border-[var(--border-subtle)]' : 'w-full'
                  }`}
                />
              )}
              {(viewMode === 'preview' || viewMode === 'split') && (
                <div
                  className={`h-full overflow-y-auto p-5 ${
                    viewMode === 'split' ? 'w-1/2' : 'w-full'
                  }`}
                >
                  <MarkdownText content={activeNote.content || '*Nothing written yet.*'} />
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-4 py-1.5 text-[11px] text-[var(--text-muted)] shrink-0">
              <span>Auto-saved locally</span>
              <span className="font-mono-num">{wordCount} words</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
