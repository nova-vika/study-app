import React, { useEffect, useState } from 'react';
import {
  ClipboardCheck,
  Play,
  Timer,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Trophy,
  AlertTriangle,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { AppState, QuizAttempt, QuizQuestion } from '../types';
import { THEORY_COURSES, getCourseById } from '../data/syllabus';
import { QUIZ_BANK } from '../data/quizBank';
import { getTodayISO } from '../utils/storage';
import { aiGenerateQuizQuestions } from '../utils/aiGenerators';

interface QuizViewProps {
  state: AppState;
  onSaveAttempt: (attempt: QuizAttempt) => void;
  onAddCustomQuestions: (qs: QuizQuestion[]) => void;
  onOpenSyllabusUnit: (courseId: string, unitNumber: number) => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const QuizView: React.FC<QuizViewProps> = ({
  state,
  onSaveAttempt,
  onAddCustomQuestions,
  onOpenSyllabusUnit,
}) => {
  const [selectedCourse, setSelectedCourse] = useState<string>('all');
  const [count, setCount] = useState<number>(8);
  const [phase, setPhase] = useState<'setup' | 'running' | 'result'>('setup');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [answers, setAnswers] = useState<{ question: QuizQuestion; chosen: number; correct: boolean }[]>([]);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [aiTopic, setAiTopic] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNote, setAiNote] = useState('');

  useEffect(() => {
    if (phase !== 'running') return;
    const t = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  const combinedBank = [...state.customQuestions, ...QUIZ_BANK];
  const availablePool = combinedBank.filter(
    (q) => selectedCourse === 'all' || q.courseId === selectedCourse
  );

  const handleAiQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTopic.trim() || aiBusy) return;
    setAiBusy(true);
    setAiNote('');
    try {
      const targetCourse = selectedCourse === 'all' ? 'it2413' : selectedCourse;
      const res = await aiGenerateQuizQuestions({
        topicOrNotes: aiTopic.trim(),
        courseId: targetCourse,
        unitNumber: 1,
        count: 5,
        apiKey: state.settings.geminiApiKey,
        model: state.settings.geminiModel,
      });
      if (res.questions.length > 0) {
        onAddCustomQuestions(res.questions);
        setQuestions(res.questions);
        setQIndex(0);
        setSelectedOpt(null);
        setAnswers([]);
        setElapsedSec(0);
        setAiTopic('');
        setPhase('running');
      } else {
        setAiNote('Add a Gemini API key in Settings to generate brand-new MCQs on any custom topic, or start the built-in 48-question bank below!');
      }
    } finally {
      setAiBusy(false);
    }
  };

  const startQuiz = () => {
    const picked = shuffle(availablePool).slice(0, Math.min(count, availablePool.length));
    setQuestions(picked);
    setQIndex(0);
    setSelectedOpt(null);
    setAnswers([]);
    setElapsedSec(0);
    setPhase('running');
  };

  const handleChoose = (optIdx: number) => {
    if (selectedOpt !== null) return;
    const q = questions[qIndex];
    setSelectedOpt(optIdx);
    setAnswers((prev) => [
      ...prev,
      { question: q, chosen: optIdx, correct: optIdx === q.correctIndex },
    ]);
  };

  const handleNext = () => {
    if (qIndex + 1 < questions.length) {
      setQIndex((i) => i + 1);
      setSelectedOpt(null);
    } else {
      const score = answers.filter((a) => a.correct).length;
      const weakSet = Array.from(
        new Set(
          answers
            .filter((a) => !a.correct)
            .map((a) => `${a.question.courseId}:u${a.question.unitNumber}`)
        )
      );
      onSaveAttempt({
        id: `qa-${Date.now()}`,
        date: getTodayISO(),
        courseId: selectedCourse,
        score,
        total: questions.length,
        accuracy: Math.round((score / questions.length) * 100),
        durationSec: elapsedSec,
        weakUnits: weakSet,
      });
      setPhase('result');
    }
  };

  const fmtTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  if (phase === 'running' && questions[qIndex]) {
    const q = questions[qIndex];
    const c = getCourseById(q.courseId);
    const pct = Math.round(((qIndex + 1) / questions.length) * 100);

    return (
      <div className="mx-auto max-w-2xl space-y-4 animate-fade-up">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-[var(--text-secondary)]">
            Question <span className="font-mono-num text-[var(--text-primary)]">{qIndex + 1}</span> / {questions.length}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] px-3 py-1 font-mono-num text-[var(--text-primary)]">
            <Timer className="h-3.5 w-3.5 text-cyan-400" />
            {fmtTime(elapsedSec)}
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
          <div
            className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="bento-card p-6 space-y-5">
          <div className="flex items-center gap-2">
            <span
              className="rounded-lg px-2.5 py-0.5 font-mono-num text-xs font-bold"
              style={{
                backgroundColor: c?.accentBg || 'var(--accent-primary-soft)',
                color: c?.color || 'var(--accent-primary)',
              }}
            >
              {c?.code} • Unit {q.unitNumber}
            </span>
          </div>

          <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)] leading-snug">
            {q.question}
          </h2>

          <div className="space-y-2.5">
            {q.options.map((opt, idx) => {
              const isChosen = selectedOpt === idx;
              const isCorrect = idx === q.correctIndex;
              let style =
                'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]';
              if (selectedOpt !== null) {
                if (isCorrect) style = 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300';
                else if (isChosen) style = 'border-rose-500/60 bg-rose-500/15 text-rose-300';
                else style = 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] opacity-60';
              }
              return (
                <button
                  key={idx}
                  onClick={() => handleChoose(idx)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition cursor-pointer ${style}`}
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-black/20 font-mono-num text-xs font-bold">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    {opt}
                  </span>
                  {selectedOpt !== null && isCorrect && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  )}
                  {selectedOpt !== null && isChosen && !isCorrect && (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  )}
                </button>
              );
            })}
          </div>

          {selectedOpt !== null && (
            <div className="space-y-3 pt-1">
              <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                <strong className="text-indigo-300">Explanation:</strong> {q.explanation}
              </div>
              <button
                onClick={handleNext}
                className="flex w-full items-center justify-center gap-2 rounded-md btn-primary py-2.5 text-sm font-medium cursor-pointer"
              >
                {qIndex + 1 < questions.length ? 'Next Question' : 'View Score Report'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (phase === 'result') {
    const score = answers.filter((a) => a.correct).length;
    const acc = Math.round((score / Math.max(1, answers.length)) * 100);
    const wrongItems = answers.filter((a) => !a.correct);

    return (
      <div className="mx-auto max-w-2xl space-y-5 animate-fade-up">
        <div className="bento-card p-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <Trophy className="h-7 w-7" />
          </div>
          <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
            {acc >= 85 ? 'Top-Rank Performance!' : acc >= 60 ? 'Solid Attempt — Keep Climbing!' : 'Good Diagnosis — Let’s Revise!'}
          </h2>
          <p className="mt-1 font-mono-num text-4xl font-bold text-emerald-400">
            {score} / {answers.length}
            <span className="ml-2 text-lg text-[var(--text-muted)]">({acc}%)</span>
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">Completed in {fmtTime(elapsedSec)}</p>

          <div className="mt-5 flex justify-center gap-3">
            <button
              onClick={startQuiz}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-600 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Retake Quiz
            </button>
            <button
              onClick={() => setPhase('setup')}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              New Subject
            </button>
          </div>
        </div>

        {wrongItems.length > 0 && (
          <div className="bento-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-amber-400">
              <AlertTriangle className="h-4 w-4" />
              <h3 className="font-display text-sm font-bold">Weak Topics to Revise</h3>
            </div>
            {wrongItems.map((item) => {
              const c = getCourseById(item.question.courseId);
              return (
                <div
                  key={item.question.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-[11px] font-bold" style={{ color: c?.color }}>
                      {c?.code} • Unit {item.question.unitNumber}
                    </span>
                    <button
                      onClick={() => onOpenSyllabusUnit(item.question.courseId, item.question.unitNumber)}
                      className="text-[11px] font-semibold text-indigo-400 hover:underline cursor-pointer"
                    >
                      Open Unit →
                    </button>
                  </div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">{item.question.question}</p>
                  <p className="text-xs text-emerald-400">
                    Correct: {item.question.options[item.question.correctIndex]}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">{item.question.explanation}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-up">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
          Practice Quiz
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          {combinedBank.length} Semester IV MCQs with instant explanations, weak-topic detection, and AI quiz generation.
        </p>
      </div>

      {/* AI Quiz Generator Bar */}
      <form onSubmit={handleAiQuiz} className="bento-card p-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={aiTopic}
          onChange={(e) => setAiTopic(e.target.value)}
          placeholder="AI Generate 5 fresh MCQs on any topic (e.g., A* Search, Angular Pipes, Banker's Algorithm)…"
          className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent-primary)]"
        />
        <button
          type="submit"
          disabled={aiBusy || !aiTopic.trim()}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg btn-primary px-4 py-2 text-xs font-semibold disabled:opacity-45 cursor-pointer"
        >
          {aiBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          Generate AI Quiz
        </button>
      </form>
      {aiNote && <p className="text-xs text-[var(--accent-amber)]">{aiNote}</p>}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="bento-card p-6 lg:col-span-7 space-y-5">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Choose Subject
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              <button
                onClick={() => setSelectedCourse('all')}
                className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                  selectedCourse === 'all'
                    ? 'border-indigo-500 bg-indigo-500/15'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="font-mono-num text-xs font-bold text-indigo-400">ALL 6</div>
                <div className="text-xs font-semibold text-[var(--text-primary)]">Full Mock Mix</div>
              </button>
              {THEORY_COURSES.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCourse(c.id)}
                  className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                    selectedCourse === c.id
                      ? 'border-transparent'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                  }`}
                  style={
                    selectedCourse === c.id
                      ? { backgroundColor: c.accentBg, boxShadow: `0 0 0 1.5px ${c.color}` }
                      : undefined
                  }
                >
                  <div className="font-mono-num text-xs font-bold" style={{ color: c.color }}>
                    {c.code}
                  </div>
                  <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {c.shortTitle}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Number of Questions ({availablePool.length} available)
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {[5, 8, 12, 20].map((n) => (
                <button
                  key={n}
                  onClick={() => setCount(n)}
                  className={`rounded-xl px-4 py-2 font-mono-num text-xs font-bold transition cursor-pointer ${
                    count === n
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {n} Qs
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={startQuiz}
            className="flex w-full items-center justify-center gap-2 rounded-md btn-primary py-2.5 text-sm font-medium cursor-pointer"
          >
            <Play className="h-4 w-4" />
            Start Mock Test
          </button>
        </div>

        {/* Recent History */}
        <div className="bento-card p-5 lg:col-span-5">
          <div className="mb-3 flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-cyan-400" />
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Recent Quiz History
            </h2>
          </div>

          {state.quizHistory.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              No attempts logged yet. Take your first mock test to track accuracy over time!
            </div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {state.quizHistory.slice(0, 10).map((att) => {
                const c = att.courseId === 'all' ? null : getCourseById(att.courseId);
                return (
                  <div
                    key={att.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5"
                  >
                    <div>
                      <div className="text-xs font-bold text-[var(--text-primary)]">
                        {c ? `${c.code} ${c.shortTitle}` : 'Full Sem 4 Mix'}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {att.date} • {fmtTime(att.durationSec)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`font-mono-num text-sm font-bold ${
                          att.accuracy >= 80
                            ? 'text-emerald-400'
                            : att.accuracy >= 60
                            ? 'text-amber-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {att.accuracy}%
                      </div>
                      <div className="font-mono-num text-[10px] text-[var(--text-muted)]">
                        {att.score}/{att.total}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
