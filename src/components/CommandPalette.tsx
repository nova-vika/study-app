import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, BookOpen, Sparkles, ArrowRight, X } from 'lucide-react';
import { THEORY_COURSES } from '../data/syllabus';
import { NavTab } from '../types';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onJumpToTopic: (courseId: string, unitNumber: number) => void;
  onAskTutor: (courseId: string, unitNumber: number, question: string) => void;
  onNavigate: (tab: NavTab) => void;
}

interface SearchItem {
  id: string;
  label: string;
  sublabel: string;
  type: 'topic' | 'unit' | 'action';
  courseId?: string;
  unitNumber?: number;
  tab?: NavTab;
  color?: string;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  onJumpToTopic,
  onAskTutor,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const allItems = useMemo<SearchItem[]>(() => {
    const items: SearchItem[] = [
      { id: 'act-studio', label: 'Open Visual Studio (UML/AI)', sublabel: 'Mermaid UML, flowcharts & AI diagrams', type: 'action', tab: 'studio' },
      { id: 'act-exams', label: 'Open Exams & Deadlines', sublabel: 'Exam dates & submission tracker', type: 'action', tab: 'exams' },
      { id: 'act-mindmap', label: 'Open Mind Map Generator', sublabel: 'Canvas editor & AI map builder', type: 'action', tab: 'mindmap' },
      { id: 'act-tutor', label: 'Open AI Tutor', sublabel: 'Notes-grounded Q&A and exam outlines', type: 'action', tab: 'tutor' },
      { id: 'act-cards', label: 'Review Flashcards', sublabel: 'SM-2 deck & AI card generator', type: 'action', tab: 'flashcards' },
      { id: 'act-quiz', label: 'Start Practice Quiz', sublabel: 'Timed MCQs & AI quiz builder', type: 'action', tab: 'quiz' },
      { id: 'act-notes', label: 'Open Notes', sublabel: 'Markdown notebook & AI summarizer', type: 'action', tab: 'notes' },
      { id: 'act-todos', label: 'Open To-Do List', sublabel: 'Daily tasks & priorities', type: 'action', tab: 'todos' },
      { id: 'act-pomodoro', label: 'Open Pomodoro Timer', sublabel: 'Café focus timer & lab tracker', type: 'action', tab: 'pomodoro' },
      { id: 'act-cgpa', label: 'Open CGPA Planner', sublabel: '10.0 scale grade simulator', type: 'action', tab: 'cgpa' },
    ];

    for (const c of THEORY_COURSES) {
      for (const u of c.units) {
        items.push({
          id: u.id,
          label: `Unit ${u.unitNumber}: ${u.title}`,
          sublabel: `${c.code} • ${c.shortTitle}`,
          type: 'unit',
          courseId: c.id,
          unitNumber: u.unitNumber,
          color: c.color,
        });
        for (const t of u.topics) {
          items.push({
            id: t.id,
            label: t.title,
            sublabel: `${c.code} • Unit ${u.unitNumber}: ${u.title}`,
            type: 'topic',
            courseId: c.id,
            unitNumber: u.unitNumber,
            color: c.color,
          });
        }
      }
    }
    return items;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 12);
    return allItems
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) || item.sublabel.toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [allItems, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-sm p-4 pt-[12vh]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--text-muted)]" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any Sem 4 topic, unit, pattern, algorithm..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
          />
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-0.5">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--text-muted)]">
              No syllabus topics matched "{query}". Try asking the AI Tutor instead!
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="group flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 hover:bg-[var(--bg-elevated)] transition"
              >
                <button
                  onClick={() => {
                    if (item.type === 'action' && item.tab) {
                      onNavigate(item.tab);
                    } else if (item.courseId && item.unitNumber) {
                      onJumpToTopic(item.courseId, item.unitNumber);
                    }
                    onClose();
                  }}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                >
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    style={{
                      backgroundColor: item.color ? `${item.color}22` : 'var(--accent-primary-soft)',
                      color: item.color || 'var(--accent-primary)',
                    }}
                  >
                    {item.type === 'action' ? (
                      <ArrowRight className="h-4 w-4" />
                    ) : (
                      <BookOpen className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {item.label}
                    </div>
                    <div className="truncate text-xs text-[var(--text-muted)]">{item.sublabel}</div>
                  </div>
                </button>

                {item.type !== 'action' && item.courseId && item.unitNumber && (
                  <button
                    onClick={() => {
                      onAskTutor(item.courseId!, item.unitNumber!, item.label);
                      onClose();
                    }}
                    className="flex shrink-0 items-center gap-1 rounded-lg bg-[var(--accent-primary-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-primary)] opacity-80 hover:opacity-100 cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" />
                    Ask AI
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
