import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  Clock,
  ArrowRight,
  Network,
  Layers,
  BookOpen,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import { AppState, DailyTask, NavTab } from '../types';
import { THEORY_COURSES, getCourseById } from '../data/syllabus';
import { calculateSGPA, calculateStreak, daysUntil, getPastDaysISO, getTodayISO } from '../utils/storage';

interface DashboardViewProps {
  state: AppState;
  dueCardsCount: number;
  onNavigate: (tab: NavTab) => void;
  onQuickAddMinutes: (minutes: number) => void;
  onToggleTask: (id: string) => void;
  onAddTask: (task: Omit<DailyTask, 'id' | 'createdAt' | 'done'>) => void;
  onDeleteTask: (id: string) => void;
  onAskTutor: (courseId: string, unitNumber: number, question: string) => void;
  onOpenSyllabusCourse: (courseId: string, unitNumber?: number) => void;
  onOpenMindMapCourse: (courseId: string, unitNumber?: number) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  dueCardsCount,
  onNavigate,
  onQuickAddMinutes,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onAskTutor,
  onOpenSyllabusCourse,
  onOpenMindMapCourse,
}) => {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCourse, setNewTaskCourse] = useState('it2413');
  const [newTaskPriority, setNewTaskPriority] = useState<'high' | 'medium' | 'low'>('medium');

  const today = getTodayISO();
  const todayLog = state.dailyLogs[today] || {
    minutes: 0,
    topicsCompleted: 0,
    cardsReviewed: 0,
    quizzesTaken: 0,
    pomodoros: 0,
  };
  const streak = useMemo(() => calculateStreak(state.dailyLogs), [state.dailyLogs]);
  const { sgpa } = useMemo(() => calculateSGPA(state.grades), [state.grades]);

  const courseStats = useMemo(() => {
    return THEORY_COURSES.map((course) => {
      const allTopics = course.units.flatMap((u) => u.topics);
      const total = allTopics.length;
      const mastered = allTopics.filter((t) => state.topicStatus[t.id] === 'mastered').length;
      const learning = allTopics.filter((t) => state.topicStatus[t.id] === 'learning').length;
      const pct = total > 0 ? Math.round(((mastered + learning * 0.4) / total) * 100) : 0;
      const nextUnit =
        course.units.find((u) =>
          u.topics.some((t) => state.topicStatus[t.id] !== 'mastered')
        ) || course.units[0];
      const nextTopic =
        nextUnit?.topics.find((t) => state.topicStatus[t.id] !== 'mastered') ||
        nextUnit?.topics[0];
      const priorityScore = course.ltpc.c * (100 - pct);
      return {
        course,
        total,
        mastered,
        learning,
        pct,
        nextUnit,
        nextTopic,
        priorityScore,
      };
    });
  }, [state.topicStatus]);

  const totalTopicsAll = courseStats.reduce((s, c) => s + c.total, 0);
  const masteredAll = courseStats.reduce((s, c) => s + c.mastered, 0);
  const overallPct = totalTopicsAll > 0 ? Math.round((masteredAll / totalTopicsAll) * 100) : 0;

  const recommended = useMemo(() => {
    return [...courseStats].sort((a, b) => b.priorityScore - a.priorityScore)[0];
  }, [courseStats]);

  const heatmapDays = useMemo(() => {
    return getPastDaysISO(84).map((iso) => {
      const log = state.dailyLogs[iso];
      const score = log
        ? log.minutes + log.topicsCompleted * 15 + log.cardsReviewed * 3 + log.quizzesTaken * 20
        : 0;
      let level = 0;
      if (score >= 120) level = 4;
      else if (score >= 70) level = 3;
      else if (score >= 30) level = 2;
      else if (score > 0) level = 1;
      return { iso, score, level, log };
    });
  }, [state.dailyLogs]);

  const dailyMinutesPct = Math.min(
    100,
    Math.round((todayLog.minutes / Math.max(1, state.settings.dailyGoalMinutes)) * 100)
  );

  const chartData = courseStats.map((s) => ({
    name: s.course.code,
    title: s.course.shortTitle,
    pct: s.pct,
    credits: s.course.ltpc.c,
    color: s.course.color,
  }));

  const handleTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    onAddTask({
      title: newTaskTitle.trim(),
      courseId: newTaskCourse || undefined,
      priority: newTaskPriority,
    });
    setNewTaskTitle('');
  };

  const labsDone = state.labs.filter((l) => l.status === 'verified' || l.status === 'viva').length;

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Clean Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            Semester IV Overview
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            {state.settings.studentName} · PSNACET B.Tech IT (Reg 2022) · {state.mindMaps.length} mind maps saved
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onQuickAddMinutes(30)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            Log +30m
          </button>
          <button
            onClick={() => onNavigate('mindmap')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <Network className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            New Mind Map
          </button>
          <button
            onClick={() => onNavigate('flashcards')}
            className="inline-flex items-center gap-1.5 rounded-md btn-primary px-3 py-1.5 text-xs font-medium cursor-pointer"
          >
            <Layers className="h-3.5 w-3.5" />
            Review ({dueCardsCount})
          </button>
        </div>
      </div>

      {/* Compact Metrics Strip */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <div className="bento-card p-4">
          <div className="text-xs text-[var(--text-muted)]">Study time today</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
              {todayLog.minutes}m
            </span>
            <span className="font-mono-num text-xs text-[var(--text-muted)]">
              / {state.settings.dailyGoalMinutes}m
            </span>
          </div>
          <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
              style={{ width: `${dailyMinutesPct}%` }}
            />
          </div>
        </div>

        <div className="bento-card p-4">
          <div className="text-xs text-[var(--text-muted)]">Current streak</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
              {streak}
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              {streak === 1 ? 'day' : 'days'}
            </span>
          </div>
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">
            {todayLog.cardsReviewed} cards · {todayLog.pomodoros} sessions today
          </p>
        </div>

        <div className="bento-card p-4">
          <div className="text-xs text-[var(--text-muted)]">Syllabus completion</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
              {overallPct}%
            </span>
            <span className="font-mono-num text-xs text-[var(--text-muted)]">
              ({masteredAll}/{totalTopicsAll})
            </span>
          </div>
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">
            Labs verified: {labsDone}/{state.labs.length}
          </p>
        </div>

        <button
          onClick={() => onNavigate('cgpa')}
          className="bento-card bento-card-interactive p-4 text-left cursor-pointer"
        >
          <div className="text-xs text-[var(--text-muted)]">Projected SGPA</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-mono-num text-2xl font-semibold text-[var(--text-primary)]">
              {sgpa.toFixed(2)}
            </span>
            <span className="font-mono-num text-xs text-[var(--text-muted)]">/ 10.00</span>
          </div>
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">
            Target {state.settings.targetSemSgpa.toFixed(1)} · 22.5 credits
          </p>
        </button>
      </div>

      {/* Main Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Up Next Card */}
        <div className="bento-card p-5 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--text-muted)]">Suggested next</span>
              {recommended && (
                <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                  {recommended.course.ltpc.c} credits · {recommended.pct}% done
                </span>
              )}
            </div>

            {recommended && (
              <>
                <h2 className="mt-2 font-display text-lg font-semibold text-[var(--text-primary)]">
                  {recommended.course.code} — {recommended.course.title}
                </h2>
                <div className="mt-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Unit {recommended.nextUnit?.unitNumber}: {recommended.nextUnit?.title}
                  </div>
                  <div className="mt-0.5 text-sm font-medium text-[var(--text-primary)]">
                    {recommended.nextTopic?.title}
                  </div>
                  {recommended.nextUnit?.examTips && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {recommended.nextUnit.examTips}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>

          {recommended && recommended.nextUnit && recommended.nextTopic && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() =>
                  onAskTutor(
                    recommended.course.id,
                    recommended.nextUnit.unitNumber,
                    recommended.nextTopic.title
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md btn-primary px-3 py-2 text-xs font-medium cursor-pointer"
              >
                Open in Tutor
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() =>
                  onOpenMindMapCourse(recommended.course.id, recommended.nextUnit.unitNumber)
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <Network className="h-3.5 w-3.5" />
                Map Unit
              </button>
              <button
                onClick={() =>
                  onOpenSyllabusCourse(recommended.course.id, recommended.nextUnit.unitNumber)
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Subject Progress Chart */}
        <div className="bento-card p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Course progress</h2>
              <p className="text-xs text-[var(--text-muted)]">Theory subjects weighted by semester credits</p>
            </div>
            <button
              onClick={() => onNavigate('syllabus')}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              View syllabus
            </button>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 18, left: 0, bottom: 4 }}>
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  stroke="var(--text-muted)"
                  fontSize={11}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={68}
                  stroke="var(--text-secondary)"
                  fontSize={11}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(128, 128, 128, 0.08)' }}
                  contentStyle={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-strong)',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                  }}
                  formatter={(value: number, _n: string, p: { payload?: { title?: string; credits?: number } }) => [
                    `${value}% (${p.payload?.credits} cr)`,
                    p.payload?.title || '',
                  ]}
                />
                <Bar dataKey="pct" radius={[0, 4, 4, 0]} barSize={16}>
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} fillOpacity={0.85} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          {/* Activity Heatmap */}
          <div className="bento-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">Activity (12 weeks)</h2>
                <p className="text-xs text-[var(--text-muted)]">Updated automatically as you study</p>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                <span>Less</span>
                {[0, 1, 2, 3, 4].map((lvl) => (
                  <span
                    key={lvl}
                    className="h-2.5 w-2.5 rounded-[2px]"
                    style={{ backgroundColor: `var(--heat-${lvl})` }}
                  />
                ))}
                <span>More</span>
              </div>
            </div>
            <div className="grid grid-cols-12 gap-1.5">
              {heatmapDays.map((day) => (
                <div
                  key={day.iso}
                  title={`${day.iso}: ${day.log?.minutes || 0}m, ${day.log?.topicsCompleted || 0} topics, ${day.log?.cardsReviewed || 0} cards`}
                  className="aspect-square rounded-[3px]"
                  style={{ backgroundColor: `var(--heat-${day.level})` }}
                />
              ))}
            </div>
          </div>

          {/* Exam Dates */}
          <div className="bento-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Upcoming exams & deadlines</h2>
              <button
                onClick={() => onNavigate('exams')}
                className="text-xs text-[var(--accent-primary)] hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>
            <div className="divide-y divide-[var(--border-subtle)]">
              {state.exams.map((ex) => {
                const left = daysUntil(ex.date);
                return (
                  <div key={ex.id} className="flex items-center justify-between py-2 first:pt-0 last:pb-0">
                    <div>
                      <div className="text-xs font-medium text-[var(--text-primary)]">{ex.label}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {ex.target} · {ex.date}
                      </div>
                    </div>
                    <span
                      className={`font-mono-num text-xs font-medium ${
                        left <= 14 ? 'text-rose-400' : left <= 45 ? 'text-amber-400' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {left >= 0 ? `${left}d left` : 'Passed'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Daily Checklist */}
        <div className="bento-card p-5 lg:col-span-6 flex flex-col">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Tasks</h2>
            <span className="font-mono-num text-xs text-[var(--text-muted)]">
              {state.tasks.filter((t) => t.done).length}/{state.tasks.length} done
            </span>
          </div>

          <form onSubmit={handleTaskSubmit} className="mb-3 flex flex-col gap-2 sm:flex-row">
            <input
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add a task…"
              className="flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent-primary)]"
            />
            <div className="flex gap-1.5">
              <select
                value={newTaskCourse}
                onChange={(e) => setNewTaskCourse(e.target.value)}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-[var(--text-secondary)] outline-none"
              >
                <option value="">General</option>
                {THEORY_COURSES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code}
                  </option>
                ))}
              </select>
              <select
                value={newTaskPriority}
                onChange={(e) => setNewTaskPriority(e.target.value as 'high' | 'medium' | 'low')}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-[var(--text-secondary)] outline-none"
              >
                <option value="high">High</option>
                <option value="medium">Med</option>
                <option value="low">Low</option>
              </select>
              <button
                type="submit"
                className="inline-flex items-center justify-center rounded-md btn-primary px-2.5 py-1.5 cursor-pointer"
                title="Add task"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </form>

          <div className="flex-1 divide-y divide-[var(--border-subtle)] overflow-y-auto max-h-72">
            {state.tasks.length === 0 ? (
              <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                No tasks yet.
              </div>
            ) : (
              state.tasks.map((task) => {
                const c = task.courseId ? getCourseById(task.courseId) : undefined;
                return (
                  <div
                    key={task.id}
                    className={`group flex items-start gap-2.5 py-2.5 ${
                      task.done ? 'opacity-50' : ''
                    }`}
                  >
                    <button
                      onClick={() => onToggleTask(task.id)}
                      className="mt-0.5 shrink-0 cursor-pointer"
                    >
                      {task.done ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Circle className="h-4 w-4 text-[var(--text-muted)] hover:text-[var(--accent-primary)]" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm ${
                          task.done
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                        {c && <span className="font-mono-num">{c.code}</span>}
                        <span className="capitalize">{task.priority} priority</span>
                      </div>
                    </div>
                    <button
                      onClick={() => onDeleteTask(task.id)}
                      className="opacity-0 group-hover:opacity-100 rounded p-1 text-[var(--text-muted)] hover:text-rose-400 transition cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
