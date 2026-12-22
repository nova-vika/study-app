import React, { useMemo, useState } from 'react';
import { Plus, CheckCircle2, Circle, Trash2, Calendar, Sparkles } from 'lucide-react';
import { AppState, DailyTask } from '../types';
import { THEORY_COURSES, getCourseById } from '../data/syllabus';
import { getTodayISO } from '../utils/storage';

interface TodoViewProps {
  state: AppState;
  onToggleTask: (id: string) => void;
  onAddTask: (task: Omit<DailyTask, 'id' | 'createdAt' | 'done'>) => void;
  onDeleteTask: (id: string) => void;
  onClearCompleted: () => void;
}

export const TodoView: React.FC<TodoViewProps> = ({
  state,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onClearCompleted,
}) => {
  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState('it2413');
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [filter, setFilter] = useState<'all' | 'active' | 'high' | 'completed'>('all');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddTask({
      title: title.trim(),
      courseId: courseId || undefined,
      priority,
      dueDate: dueDate || undefined,
    });
    setTitle('');
  };

  const filtered = useMemo(() => {
    return state.tasks.filter((t) => {
      if (filter === 'active') return !t.done;
      if (filter === 'high') return !t.done && t.priority === 'high';
      if (filter === 'completed') return t.done;
      return true;
    });
  }, [state.tasks, filter]);

  const doneCount = state.tasks.filter((t) => t.done).length;
  const pct = state.tasks.length > 0 ? Math.round((doneCount / state.tasks.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
            To-Do List
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Daily study tasks organized by subject and priority.
          </p>
        </div>
        <div className="text-right">
          <div className="font-mono-num text-lg font-semibold text-[var(--accent-primary)]">
            {doneCount} / {state.tasks.length} done ({pct}%)
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
        <div
          className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Add Task Form */}
      <form onSubmit={handleSubmit} className="bento-card p-4 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What do you want to finish today?"
          className="sm:col-span-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent-primary)]"
        />
        <select
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
          className="sm:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-xs text-[var(--text-secondary)] outline-none"
        >
          <option value="">General</option>
          {THEORY_COURSES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code}
            </option>
          ))}
        </select>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as 'high' | 'medium' | 'low')}
          className="sm:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-xs text-[var(--text-secondary)] outline-none"
        >
          <option value="high">High priority</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="sm:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-2 font-mono-num text-xs text-[var(--text-primary)] outline-none"
        />
        <button
          type="submit"
          className="sm:col-span-1 inline-flex items-center justify-center rounded-lg btn-primary py-2 text-xs font-semibold cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1">
          {([
            ['all', 'All'],
            ['active', 'Active'],
            ['high', 'High Priority'],
            ['completed', 'Completed'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={`rounded-md px-3 py-1 text-xs font-medium transition cursor-pointer ${
                filter === id
                  ? 'bg-[var(--accent-primary)] text-[#fffaf3]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {doneCount > 0 && (
          <button
            onClick={onClearCompleted}
            className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent-rose)] cursor-pointer"
          >
            Clear completed ({doneCount})
          </button>
        )}
      </div>

      {/* Task List */}
      <div className="bento-card divide-y divide-[var(--border-subtle)] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 text-center text-xs text-[var(--text-muted)]">
            <Sparkles className="h-6 w-6 mx-auto mb-2 text-[var(--accent-primary)] opacity-60" />
            Nothing here! Enjoy your coffee or add a fresh goal above.
          </div>
        ) : (
          filtered.map((task) => {
            const c = task.courseId ? getCourseById(task.courseId) : undefined;
            return (
              <div
                key={task.id}
                className={`group flex items-center gap-3 px-4 py-3.5 hover:bg-[var(--bg-card-hover)] transition ${
                  task.done ? 'opacity-55' : ''
                }`}
              >
                <button onClick={() => onToggleTask(task.id)} className="shrink-0 cursor-pointer">
                  {task.done ? (
                    <CheckCircle2 className="h-5 w-5 text-[var(--accent-emerald)]" />
                  ) : (
                    <Circle className="h-5 w-5 text-[var(--text-muted)] hover:text-[var(--accent-primary)]" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-sm font-medium ${
                      task.done
                        ? 'line-through text-[var(--text-muted)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {task.title}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                    {c && <span className="font-mono-num text-[var(--accent-primary)]">{c.code}</span>}
                    <span
                      className={`capitalize font-medium ${
                        task.priority === 'high'
                          ? 'text-[var(--accent-rose)]'
                          : task.priority === 'medium'
                          ? 'text-[var(--accent-amber)]'
                          : ''
                      }`}
                    >
                      {task.priority}
                    </span>
                    {task.dueDate && (
                      <span className="inline-flex items-center gap-1 font-mono-num">
                        <Calendar className="h-3 w-3" /> {task.dueDate}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => onDeleteTask(task.id)}
                  className="opacity-0 group-hover:opacity-100 rounded p-1.5 text-[var(--text-muted)] hover:text-[var(--accent-rose)] transition cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
