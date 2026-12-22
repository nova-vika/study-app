import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock3,
  ChevronDown,
  ChevronRight,
  Sparkles,
  BookMarked,
  ExternalLink,
  Lightbulb,
  StickyNote,
  CheckCheck,
  Info,
  Network,
} from 'lucide-react';
import { AppState, TopicStatus } from '../types';
import { COURSES, THEORY_COURSES } from '../data/syllabus';

interface SyllabusViewProps {
  state: AppState;
  initialCourseId?: string;
  initialUnitNumber?: number;
  onCycleTopicStatus: (topicId: string) => void;
  onMarkUnitAll: (topicIds: string[], status: TopicStatus) => void;
  onUpdateUnitNote: (unitId: string, note: string) => void;
  onAskTutor: (courseId: string, unitNumber: number, question: string) => void;
  onOpenMindMap: (courseId: string, unitNumber?: number) => void;
}

export const SyllabusView: React.FC<SyllabusViewProps> = ({
  state,
  initialCourseId,
  initialUnitNumber,
  onCycleTopicStatus,
  onMarkUnitAll,
  onUpdateUnitNote,
  onAskTutor,
  onOpenMindMap,
}) => {
  const [selectedCourseId, setSelectedCourseId] = useState(initialCourseId || 'it2413');
  const [expandedUnit, setExpandedUnit] = useState<number>(initialUnitNumber || 1);
  const [showNoteUnit, setShowNoteUnit] = useState<string | null>(null);

  useEffect(() => {
    if (initialCourseId) setSelectedCourseId(initialCourseId);
    if (initialUnitNumber) setExpandedUnit(initialUnitNumber);
  }, [initialCourseId, initialUnitNumber]);

  const course = THEORY_COURSES.find((c) => c.id === selectedCourseId) || THEORY_COURSES[0];
  const nccCourse = COURSES.find((c) => c.id === 'nc2471');

  const getProgress = (courseId: string) => {
    const c = THEORY_COURSES.find((x) => x.id === courseId);
    if (!c) return { pct: 0, mastered: 0, total: 0 };
    const topics = c.units.flatMap((u) => u.topics);
    const mastered = topics.filter((t) => state.topicStatus[t.id] === 'mastered').length;
    const learning = topics.filter((t) => state.topicStatus[t.id] === 'learning').length;
    return {
      pct: topics.length > 0 ? Math.round(((mastered + learning * 0.4) / topics.length) * 100) : 0,
      mastered,
      total: topics.length,
    };
  };

  const statusBadge = (status: TopicStatus) => {
    if (status === 'mastered') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" /> Mastered
        </span>
      );
    }
    if (status === 'learning') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-400">
          <Clock3 className="h-3.5 w-3.5" /> Learning
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/15 px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
        <Circle className="h-3.5 w-3.5" /> To Do
      </span>
    );
  };

  const activeProg = getProgress(course.id);

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
            Semester IV Syllabus & Notes
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Exact PSNACET B.Tech IT Reg 2022 curriculum. Click any topic to cycle <span className="text-[var(--text-primary)] font-medium">To Do → Learning → Mastered</span>.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 font-mono-num">
            {activeProg.mastered}/{activeProg.total} mastered in {course.code}
          </span>
        </div>
      </div>

      {/* Subject Selector Pills */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
        {THEORY_COURSES.map((c) => {
          const prog = getProgress(c.id);
          const isSelected = c.id === course.id;
          return (
            <button
              key={c.id}
              onClick={() => {
                setSelectedCourseId(c.id);
                setExpandedUnit(1);
              }}
              className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                isSelected
                  ? 'border-transparent shadow-lg'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)]'
              }`}
              style={
                isSelected
                  ? {
                      backgroundColor: c.accentBg,
                      boxShadow: `0 0 0 1.5px ${c.color}`,
                    }
                  : undefined
              }
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono-num text-[11px] font-bold" style={{ color: c.color }}>
                  {c.code}
                </span>
                <span className="rounded-md bg-black/20 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--text-secondary)]">
                  {c.ltpc.c} CR
                </span>
              </div>
              <div className="mt-1 truncate text-xs font-bold text-[var(--text-primary)]">
                {c.shortTitle}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/20">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${prog.pct}%`, backgroundColor: c.color }}
                  />
                </div>
                <span className="font-mono-num text-[10px] font-semibold text-[var(--text-secondary)]">
                  {prog.pct}%
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Course Header Card */}
      <div className="bento-card p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-lg px-2 py-0.5 font-mono-num text-xs font-bold"
                style={{ backgroundColor: course.accentBg, color: course.color }}
              >
                {course.code}
              </span>
              <span className="rounded-lg bg-[var(--bg-elevated)] px-2 py-0.5 font-mono-num text-xs text-[var(--text-secondary)]">
                {course.category} • L-T-P-C: {course.ltpc.l}-{course.ltpc.t}-{course.ltpc.p}-{course.ltpc.c}
              </span>
              {course.ltpc.c === 4 && (
                <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-400">
                  Highest credit (4 cr)
                </span>
              )}
            </div>
            <h2 className="mt-2 font-display text-xl font-semibold text-[var(--text-primary)]">
              {course.title}
            </h2>
            {course.note && (
              <p className="mt-1 text-xs font-medium text-amber-400">{course.note}</p>
            )}
          </div>

          <div className="flex flex-wrap shrink-0 gap-2">
            <button
              onClick={() => onOpenMindMap(course.id)}
              className="flex items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              <Network className="h-3.5 w-3.5" />
              Create Mind Map
            </button>
            <button
              onClick={() => onAskTutor(course.id, expandedUnit, `Unit ${expandedUnit} full revision`)}
              className="flex items-center justify-center gap-1.5 rounded-md btn-primary px-3.5 py-2 text-xs font-medium cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Revise Unit {expandedUnit}
            </button>
          </div>
        </div>
      </div>

      {/* Units Accordions */}
      <div className="space-y-3">
        {course.units.map((unit) => {
          const isOpen = expandedUnit === unit.unitNumber;
          const uMastered = unit.topics.filter((t) => state.topicStatus[t.id] === 'mastered').length;
          const uLearning = unit.topics.filter((t) => state.topicStatus[t.id] === 'learning').length;
          const uPct = Math.round(((uMastered + uLearning * 0.4) / unit.topics.length) * 100);
          const noteOpen = showNoteUnit === unit.id;
          const savedNote = state.unitNotes[unit.id] || '';

          return (
            <div key={unit.id} className="bento-card overflow-hidden">
              <div className="flex items-center justify-between gap-3 p-4 hover:bg-[var(--bg-card-hover)] transition">
                <button
                  onClick={() => setExpandedUnit(isOpen ? 0 : unit.unitNumber)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                >
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  )}
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono-num text-sm font-bold"
                    style={{ backgroundColor: course.accentBg, color: course.color }}
                  >
                    U{unit.unitNumber}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm sm:text-base font-bold text-[var(--text-primary)]">
                      {unit.title}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                      <span>{unit.hours} periods</span>
                      <span>•</span>
                      <span className="font-mono-num">
                        {uMastered}/{unit.topics.length} mastered
                      </span>
                      {savedNote.trim() && (
                        <>
                          <span>•</span>
                          <span className="text-indigo-400">Has notes</span>
                        </>
                      )}
                    </div>
                  </div>
                </button>

                <div className="hidden sm:flex items-center gap-3">
                  <div className="w-24 h-1.5 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${uPct}%`, backgroundColor: course.color }}
                    />
                  </div>
                  <span className="w-9 text-right font-mono-num text-xs font-semibold text-[var(--text-secondary)]">
                    {uPct}%
                  </span>
                </div>
              </div>

              {isOpen && (
                <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-base)]/40 p-4 space-y-3">
                  {/* Exam tip + actions */}
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    {unit.examTips && (
                      <div className="flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-300 flex-1">
                        <Lightbulb className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
                        <span>{unit.examTips}</span>
                      </div>
                    )}
                    <div className="flex shrink-0 gap-2">
                      <button
                        onClick={() => setShowNoteUnit(noteOpen ? null : unit.id)}
                        className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                      >
                        <StickyNote className="h-3.5 w-3.5 text-indigo-400" />
                        {noteOpen ? 'Hide Notes' : 'Unit Notes'}
                      </button>
                      <button
                        onClick={() =>
                          onMarkUnitAll(
                            unit.topics.map((t) => t.id),
                            uMastered === unit.topics.length ? 'todo' : 'mastered'
                          )
                        }
                        className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/20 cursor-pointer"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        {uMastered === unit.topics.length ? 'Reset Unit' : 'Master All'}
                      </button>
                    </div>
                  </div>

                  {/* Inline RemNote-style Notes Editor */}
                  {noteOpen && (
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3">
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="font-semibold text-[var(--text-primary)]">
                          Personal Notes — {course.code} Unit {unit.unitNumber}
                        </span>
                        <span className="text-[var(--text-muted)]">Auto-saved locally</span>
                      </div>
                      <textarea
                        value={savedNote}
                        onChange={(e) => onUpdateUnitNote(unit.id, e.target.value)}
                        rows={5}
                        placeholder="Paste key formulas, definitions, diagrams, exam hints, or professor highlights here..."
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] p-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent-primary)] font-mono-num"
                      />
                    </div>
                  )}

                  {/* Topic Checklist */}
                  <div className="space-y-1.5">
                    {unit.topics.map((topic) => {
                      const status = state.topicStatus[topic.id] || 'todo';
                      return (
                        <div
                          key={topic.id}
                          className="group flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 hover:border-[var(--border-strong)] transition"
                        >
                          <button
                            onClick={() => onCycleTopicStatus(topic.id)}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                          >
                            {statusBadge(status)}
                            <span
                              className={`text-sm font-medium ${
                                status === 'mastered'
                                  ? 'text-[var(--text-muted)] line-through'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {topic.title}
                            </span>
                          </button>

                          <button
                            onClick={() => onAskTutor(course.id, unit.unitNumber, topic.title)}
                            className="flex shrink-0 items-center gap-1 rounded-lg bg-[var(--accent-primary-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-primary)] opacity-85 hover:opacity-100 cursor-pointer"
                          >
                            <Sparkles className="h-3 w-3" />
                            Explain
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Textbooks, Objectives & References */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="bento-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-indigo-400" />
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Prescribed Textbooks ({course.code})
            </h3>
          </div>
          <div className="space-y-2.5">
            {course.textbooks.map((tb, i) => (
              <div
                key={i}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
              >
                <p className="text-xs font-semibold text-[var(--text-primary)]">{tb.title}</p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{tb.authors}</p>
                <p className="text-[11px] text-[var(--text-muted)]">{tb.publisher}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="bento-card p-5 space-y-4">
          <div>
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)] mb-2">
              Course Objectives
            </h3>
            <ul className="space-y-1.5">
              {course.objectives.map((obj, idx) => (
                <li key={idx} className="flex gap-2 text-xs text-[var(--text-secondary)]">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: course.color }} />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          {course.webRefs && course.webRefs.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                Official Web References
              </h4>
              <div className="flex flex-wrap gap-2">
                {course.webRefs.map((ref) => (
                  <a
                    key={ref.url}
                    href={ref.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium text-cyan-400 hover:border-cyan-500/40"
                  >
                    {ref.label}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {nccCourse && (
            <div className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--text-muted)]">
              <Info className="h-4 w-4 shrink-0 text-[var(--text-secondary)] mt-0.5" />
              <span>
                <strong className="text-[var(--text-primary)]">{nccCourse.code} ({nccCourse.title}, 3# cr):</strong>{' '}
                {nccCourse.note}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
