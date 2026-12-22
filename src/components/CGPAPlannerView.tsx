import React, { useMemo } from 'react';
import { Trophy, Calculator, Info, Sparkles, TrendingUp } from 'lucide-react';
import { AppState, GradeLetter } from '../types';
import { CGPA_COURSES, COURSES, GRADE_POINTS, TOTAL_CGPA_CREDITS } from '../data/syllabus';
import { calculateSGPA } from '../utils/storage';

interface CGPAPlannerViewProps {
  state: AppState;
  onUpdateGrade: (courseId: string, grade: GradeLetter) => void;
  onSetAllGrades: (grades: Record<string, GradeLetter>) => void;
  onUpdateSettings: (partial: Partial<AppState['settings']>) => void;
}

const GRADE_LIST: GradeLetter[] = ['O', 'A+', 'A', 'B+', 'B', 'C', 'U'];

export const CGPAPlannerView: React.FC<CGPAPlannerViewProps> = ({
  state,
  onUpdateGrade,
  onSetAllGrades,
  onUpdateSettings,
}) => {
  const { sgpa, totalPoints } = useMemo(() => calculateSGPA(state.grades), [state.grades]);
  const nccCourse = COURSES.find((c) => c.id === 'nc2471');

  const newCumCgpa = useMemo(() => {
    const prevCred = Math.max(0, state.settings.prevCredits);
    const prevPts = state.settings.prevCgpa * prevCred;
    const totCred = prevCred + TOTAL_CGPA_CREDITS;
    return totCred > 0 ? (prevPts + totalPoints) / totCred : sgpa;
  }, [state.settings.prevCgpa, state.settings.prevCredits, totalPoints, sgpa]);

  const cgpaDelta = newCumCgpa - state.settings.prevCgpa;

  // How many O grades needed to hit targetSemSgpa?
  const targetPointsNeeded = state.settings.targetSemSgpa * TOTAL_CGPA_CREDITS;
  const pointGap = targetPointsNeeded - totalPoints;

  const applyPreset = (type: 'perfect' | 'rank1' | 'strong') => {
    const next: Record<string, GradeLetter> = {};
    for (const c of CGPA_COURSES) {
      if (type === 'perfect') next[c.id] = 'O';
      else if (type === 'rank1') {
        next[c.id] = c.type === 'lab' || c.id === 'it2413' || c.id === 'ge2421' ? 'O' : 'A+';
      } else {
        next[c.id] = c.type === 'lab' ? 'O' : 'A+';
      }
    }
    onSetAllGrades(next);
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
            10.0 Scale CGPA & SGPA Planner
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Exact <strong className="text-[var(--text-primary)]">PSNACET Sem IV (22.5 credits)</strong> simulator. Test grade combos to plan your Rank #1 strategy.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => applyPreset('perfect')}
            className="rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/25 cursor-pointer"
          >
            All O (10.0)
          </button>
          <button
            onClick={() => applyPreset('rank1')}
            className="rounded-xl border border-indigo-500/30 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/25 cursor-pointer"
          >
            Rank #1 Mix
          </button>
          <button
            onClick={() => applyPreset('strong')}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Labs O / Theory A+
          </button>
        </div>
      </div>

      {/* Live Output Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="bento-card p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <Trophy className="h-4 w-4 text-emerald-500" />
            Semester IV Projected SGPA
          </div>
          <div className="mt-2 font-mono-num text-4xl font-bold text-emerald-400">
            {sgpa.toFixed(2)}
            <span className="ml-1.5 text-sm font-normal text-[var(--text-muted)]">/ 10.00</span>
          </div>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
            <span className="font-mono-num font-semibold">{totalPoints.toFixed(1)}</span> grade points ÷{' '}
            <span className="font-mono-num font-semibold">{TOTAL_CGPA_CREDITS}</span> credits
          </p>
        </div>

        <div className="bento-card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
            <TrendingUp className="h-4 w-4 text-cyan-400" />
            New Cumulative CGPA (after Sem 4)
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono-num text-4xl font-bold text-[var(--text-primary)]">
              {newCumCgpa.toFixed(2)}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 font-mono-num text-xs font-bold ${
                cgpaDelta >= 0
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-rose-500/15 text-rose-400'
              }`}
            >
              {cgpaDelta >= 0 ? '+' : ''}
              {cgpaDelta.toFixed(2)}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
            Combined total: <span className="font-mono-num">{(state.settings.prevCredits + TOTAL_CGPA_CREDITS).toFixed(1)}</span> credits
          </p>
        </div>

        <div className="bento-card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
            <Sparkles className="h-4 w-4 text-indigo-400" />
            Target SGPA Status ({state.settings.targetSemSgpa.toFixed(1)})
          </div>
          <div className="mt-2 font-display text-lg font-bold text-[var(--text-primary)]">
            {pointGap <= 0 ? (
              <span className="text-emerald-400">Goal achieved! +{Math.abs(pointGap).toFixed(1)} pts buffer</span>
            ) : (
              <span className="text-amber-400">Need +{pointGap.toFixed(1)} more grade pts</span>
            )}
          </div>
          <input
            type="range"
            min={7.0}
            max={10.0}
            step={0.1}
            value={state.settings.targetSemSgpa}
            onChange={(e) => onUpdateSettings({ targetSemSgpa: Number(e.target.value) })}
            className="mt-3 w-full"
          />
          <p className="text-[11px] text-[var(--text-muted)]">
            Tip: Upgrading a 4-credit course (<span className="font-mono-num font-semibold text-[var(--text-secondary)]">IT2413</span>) by 1 grade gives +4 pts!
          </p>
        </div>
      </div>

      {/* Previous Semesters Input */}
      <div className="bento-card p-4 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
          <Calculator className="h-4 w-4 text-indigo-400" />
          Previous 3 Semesters:
        </div>
        <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          Current CGPA
          <input
            type="number"
            min={0}
            max={10}
            step={0.01}
            value={state.settings.prevCgpa}
            onChange={(e) => onUpdateSettings({ prevCgpa: Math.min(10, Math.max(0, Number(e.target.value) || 0)) })}
            className="w-20 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 font-mono-num text-xs text-[var(--text-primary)] outline-none focus:border-indigo-400"
          />
        </label>
        <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          Credits Completed
          <input
            type="number"
            min={0}
            max={160}
            step={0.5}
            value={state.settings.prevCredits}
            onChange={(e) => onUpdateSettings({ prevCredits: Math.max(0, Number(e.target.value) || 0) })}
            className="w-20 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 font-mono-num text-xs text-[var(--text-primary)] outline-none focus:border-indigo-400"
          />
        </label>
      </div>

      {/* Course Grade Selector Table */}
      <div className="bento-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                <th className="px-4 py-3">Course</th>
                <th className="px-3 py-3">Type</th>
                <th className="px-3 py-3 text-center">Credits</th>
                <th className="px-4 py-3">Expected Grade</th>
                <th className="px-4 py-3 text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {CGPA_COURSES.map((c) => {
                const grade = state.grades[c.id] || 'A+';
                const gp = GRADE_POINTS[grade] ?? 0;
                const weighted = gp * c.ltpc.c;
                return (
                  <tr key={c.id} className="hover:bg-[var(--bg-card-hover)] transition">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: c.color }}
                        />
                        <div>
                          <div className="text-sm font-semibold text-[var(--text-primary)]">
                            {c.title}
                          </div>
                          <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                            {c.code}
                            {c.ltpc.c === 4 && (
                              <span className="ml-2 text-amber-500 font-medium">· 4 credits</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                        {c.type}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center font-mono-num text-sm font-bold text-[var(--text-primary)]">
                      {c.ltpc.c}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {GRADE_LIST.map((g) => (
                          <button
                            key={g}
                            onClick={() => onUpdateGrade(c.id, g)}
                            className={`rounded-lg px-2 py-1 font-mono-num text-xs font-bold transition cursor-pointer ${
                              grade === g
                                ? g === 'O'
                                  ? 'bg-emerald-500 text-white'
                                  : g === 'U'
                                  ? 'bg-rose-500 text-white'
                                  : 'bg-[var(--accent-primary)] text-white'
                                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {g}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num text-sm font-bold text-[var(--text-primary)]">
                      {weighted.toFixed(1)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* NC2471 Footer Note */}
        {nccCourse && (
          <div className="flex items-start gap-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-xs text-[var(--text-muted)]">
            <Info className="h-4 w-4 shrink-0 text-cyan-400 mt-0.5" />
            <span>
              <strong className="text-[var(--text-primary)]">{nccCourse.code} — {nccCourse.title} (3# Credits):</strong>{' '}
              Per your official PSNACET syllabus footnote, NCC Level 2 grades appear on the mark sheet but are <strong>excluded from CGPA computation</strong>.
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
