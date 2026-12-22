import React, { useState } from 'react';
import {
  CalendarClock,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  Circle,
  AlertCircle,
} from 'lucide-react';
import { AppState, DeadlineItem, ExamMilestone } from '../types';
import { COURSES, getCourseById } from '../data/syllabus';
import { addDaysISO, daysUntil, getTodayISO } from '../utils/storage';

interface ExamsDeadlinesViewProps {
  state: AppState;
  onUpdateExams: (exams: ExamMilestone[]) => void;
  onSaveDeadlines: (deadlines: DeadlineItem[]) => void;
}

const CATEGORIES: DeadlineItem['category'][] = [
  'assignment',
  'record',
  'project',
  'seminar',
  'viva',
  'other',
];

export const ExamsDeadlinesView: React.FC<ExamsDeadlinesViewProps> = ({
  state,
  onUpdateExams,
  onSaveDeadlines,
}) => {
  const [newExamLabel, setNewExamLabel] = useState('');
  const [newExamDate, setNewExamDate] = useState(addDaysISO(getTodayISO(), 30));
  const [newExamTarget, setNewExamTarget] = useState('');

  // Deadline form
  const [dlTitle, setDlTitle] = useState('');
  const [dlCourse, setDlCourse] = useState('it2413');
  const [dlCategory, setDlCategory] = useState<DeadlineItem['category']>('assignment');
  const [dlDue, setDlDue] = useState(addDaysISO(getTodayISO(), 7));
  const [dlPriority, setDlPriority] = useState<DeadlineItem['priority']>('high');
  const [dlFilter, setDlFilter] = useState<'all' | 'active' | 'submitted'>('active');

  const handleAddExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExamLabel.trim()) return;
    onUpdateExams([
      ...state.exams,
      {
        id: `ex-${Date.now()}`,
        label: newExamLabel.trim(),
        date: newExamDate,
        target: newExamTarget.trim() || 'Syllabus target',
      },
    ]);
    setNewExamLabel('');
    setNewExamTarget('');
  };

  const handleAddDeadline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dlTitle.trim()) return;
    const item: DeadlineItem = {
      id: `dl-${Date.now()}`,
      title: dlTitle.trim(),
      courseId: dlCourse || undefined,
      category: dlCategory,
      dueDate: dlDue,
      priority: dlPriority,
      status: 'pending',
    };
    onSaveDeadlines([item, ...state.deadlines]);
    setDlTitle('');
  };

  const cycleStatus = (id: string) => {
    const order: DeadlineItem['status'][] = ['pending', 'in_progress', 'submitted'];
    onSaveDeadlines(
      state.deadlines.map((d) =>
        d.id === id ? { ...d, status: order[(order.indexOf(d.status) + 1) % order.length] } : d
      )
    );
  };

  const filteredDeadlines = state.deadlines
    .filter((d) => {
      if (dlFilter === 'active') return d.status !== 'submitted';
      if (dlFilter === 'submitted') return d.status === 'submitted';
      return true;
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const urgentCount = state.deadlines.filter(
    (d) => d.status !== 'submitted' && daysUntil(d.dueDate) <= 7
  ).length;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
            Exams & Deadlines
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Set your exact semester exam schedule and track assignments, records, and projects.
          </p>
        </div>
        {urgentCount > 0 && (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-rose)]/30 bg-[var(--accent-rose)]/10 px-3 py-1.5 text-xs font-medium text-[var(--accent-rose)]">
            <AlertCircle className="h-3.5 w-3.5" />
            {urgentCount} due within 7 days
          </div>
        )}
      </div>

      {/* SECTION 1: EXAM DATES */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <CalendarClock className="h-4 w-4 text-[var(--accent-primary)]" />
          Exam Dates Setup
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {state.exams.map((ex) => {
            const left = daysUntil(ex.date);
            return (
              <div key={ex.id} className="bento-card p-4 space-y-2.5 group">
                <div className="flex items-start justify-between gap-2">
                  <input
                    value={ex.label}
                    onChange={(e) =>
                      onUpdateExams(
                        state.exams.map((x) => (x.id === ex.id ? { ...x, label: e.target.value } : x))
                      )
                    }
                    className="w-full bg-transparent text-sm font-semibold text-[var(--text-primary)] outline-none focus:underline"
                  />
                  {state.exams.length > 1 && (
                    <button
                      onClick={() => onUpdateExams(state.exams.filter((x) => x.id !== ex.id))}
                      className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--accent-rose)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div
                  className={`font-mono-num text-3xl font-bold ${
                    left <= 14
                      ? 'text-[var(--accent-rose)]'
                      : left <= 45
                      ? 'text-[var(--accent-amber)]'
                      : 'text-[var(--accent-primary)]'
                  }`}
                >
                  {left >= 0 ? `${left}d` : 'Done'}
                </div>

                <input
                  value={ex.target}
                  onChange={(e) =>
                    onUpdateExams(
                      state.exams.map((x) => (x.id === ex.id ? { ...x, target: e.target.value } : x))
                    )
                  }
                  className="w-full bg-transparent text-xs text-[var(--text-secondary)] outline-none"
                />

                <input
                  type="date"
                  value={ex.date}
                  onChange={(e) =>
                    onUpdateExams(
                      state.exams.map((x) => (x.id === ex.id ? { ...x, date: e.target.value } : x))
                    )
                  }
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1 font-mono-num text-xs text-[var(--text-primary)] outline-none"
                />
              </div>
            );
          })}
        </div>

        {/* Add Custom Exam */}
        <form onSubmit={handleAddExam} className="bento-card p-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={newExamLabel}
            onChange={(e) => setNewExamLabel(e.target.value)}
            placeholder="Add exam (e.g., OS Lab External Viva)…"
            className="flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
          />
          <input
            value={newExamTarget}
            onChange={(e) => setNewExamTarget(e.target.value)}
            placeholder="Syllabus scope"
            className="sm:w-44 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
          />
          <input
            type="date"
            value={newExamDate}
            onChange={(e) => setNewExamDate(e.target.value)}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 font-mono-num text-xs text-[var(--text-primary)] outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 rounded-md btn-primary px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Exam
          </button>
        </form>
      </div>

      {/* SECTION 2: DEADLINE MANAGER */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Submission & Deadline Manager
          </h2>
          <div className="flex gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] p-0.5">
            {(['active', 'submitted', 'all'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setDlFilter(f)}
                className={`rounded px-2.5 py-1 text-[11px] font-medium capitalize cursor-pointer ${
                  dlFilter === f
                    ? 'bg-[var(--accent-primary)] text-[#fffaf3]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAddDeadline} className="bento-card p-3.5 grid grid-cols-1 gap-2 sm:grid-cols-12">
          <input
            value={dlTitle}
            onChange={(e) => setDlTitle(e.target.value)}
            placeholder="Assignment, record, or project submission…"
            className="sm:col-span-4 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
          />
          <select
            value={dlCourse}
            onChange={(e) => setDlCourse(e.target.value)}
            className="sm:col-span-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-[var(--text-secondary)] outline-none"
          >
            <option value="">General</option>
            {COURSES.filter((c) => c.type !== 'optional').map((c) => (
              <option key={c.id} value={c.id}>
                {c.code}
              </option>
            ))}
          </select>
          <select
            value={dlCategory}
            onChange={(e) => setDlCategory(e.target.value as DeadlineItem['category'])}
            className="sm:col-span-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-1.5 text-xs capitalize text-[var(--text-secondary)] outline-none"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={dlDue}
            onChange={(e) => setDlDue(e.target.value)}
            className="sm:col-span-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-1.5 font-mono-num text-xs text-[var(--text-primary)] outline-none"
          />
          <select
            value={dlPriority}
            onChange={(e) => setDlPriority(e.target.value as DeadlineItem['priority'])}
            className="sm:col-span-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-[var(--text-secondary)] outline-none"
          >
            <option value="high">High</option>
            <option value="medium">Med</option>
            <option value="low">Low</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-1 inline-flex items-center justify-center rounded-md btn-primary py-1.5 text-xs font-semibold cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        </form>

        <div className="bento-card divide-y divide-[var(--border-subtle)] overflow-hidden">
          {filteredDeadlines.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              No deadlines in this filter. Nice and clear!
            </div>
          ) : (
            filteredDeadlines.map((d) => {
              const left = daysUntil(d.dueDate);
              const c = d.courseId ? getCourseById(d.courseId) : undefined;
              return (
                <div
                  key={d.id}
                  className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--bg-card-hover)] transition ${
                    d.status === 'submitted' ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <button onClick={() => cycleStatus(d.id)} className="mt-0.5 cursor-pointer" title="Cycle status">
                      {d.status === 'submitted' ? (
                        <CheckCircle2 className="h-4 w-4 text-[var(--accent-emerald)]" />
                      ) : d.status === 'in_progress' ? (
                        <Clock className="h-4 w-4 text-[var(--accent-amber)]" />
                      ) : (
                        <Circle className="h-4 w-4 text-[var(--text-muted)]" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-medium ${
                          d.status === 'submitted'
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {d.title}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                        {c && (
                          <span className="font-mono-num text-[var(--accent-primary)]">{c.code}</span>
                        )}
                        <span className="capitalize">{d.category}</span>
                        <span>·</span>
                        <span className="capitalize">{d.status.replace('_', ' ')}</span>
                        <span>·</span>
                        <span className="font-mono-num">{d.dueDate}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono-num text-xs font-semibold ${
                        d.status === 'submitted'
                          ? 'bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]'
                          : left < 0
                          ? 'bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]'
                          : left <= 5
                          ? 'bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]'
                          : left <= 14
                          ? 'bg-[var(--accent-amber)]/15 text-[var(--accent-amber)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {d.status === 'submitted'
                        ? 'Submitted'
                        : left < 0
                        ? `${Math.abs(left)}d overdue`
                        : left === 0
                        ? 'Due today'
                        : `${left}d left`}
                    </span>
                    <button
                      onClick={() => onSaveDeadlines(state.deadlines.filter((x) => x.id !== d.id))}
                      className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--accent-rose)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
