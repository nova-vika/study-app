import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Timer, FlaskConical, CheckCircle2, Code2, Circle, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { AppState, LabStatus } from '../types';
import { LAB_COURSES, THEORY_COURSES, getCourseById } from '../data/syllabus';

interface FocusLabsViewProps {
  state: AppState;
  onCompletePomodoro: (courseId: string, minutes: number) => void;
  onCycleLabStatus: (labId: string) => void;
}

const PRESETS = [
  { label: 'Focus 25m', minutes: 25 },
  { label: 'Deep Work 50m', minutes: 50 },
  { label: 'Quick Sprint 15m', minutes: 15 },
  { label: 'Break 5m', minutes: 5 },
];

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.95);
  } catch {
    // Audio unavailable
  }
}

export const FocusLabsView: React.FC<FocusLabsViewProps> = ({
  state,
  onCompletePomodoro,
  onCycleLabStatus,
}) => {
  const [presetMinutes, setPresetMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [focusCourse, setFocusCourse] = useState('it2413');
  const [selectedLab, setSelectedLab] = useState('it2481');
  const [cafeSound, setCafeSound] = useState(false);
  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Soft Web Audio café brown-noise generator
  useEffect(() => {
    if (!cafeSound) {
      audioCtxRef.current?.close().catch(() => {});
      audioCtxRef.current = null;
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 1.8;
      }
      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const gain = ctx.createGain();
      gain.gain.value = 0.08;
      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      whiteNoise.start(0);
    } catch {
      // ignore audio restriction errors
    }
    return () => {
      audioCtxRef.current?.close().catch(() => {});
      audioCtxRef.current = null;
    };
  }, [cafeSound]);

  useEffect(() => {
    if (!running) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }
    timerRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playChime();
          if (presetMinutes >= 15) {
            onCompletePomodoro(focusCourse, presetMinutes);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [running, presetMinutes, focusCourse, onCompletePomodoro]);

  const switchPreset = (mins: number) => {
    setRunning(false);
    setPresetMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const pct = ((presetMinutes * 60 - secondsLeft) / (presetMinutes * 60)) * 100;
  const ringR = 88;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC - (pct / 100) * ringC;

  const labExperiments = state.labs.filter((l) => l.courseId === selectedLab);
  const activeCourse = getCourseById(focusCourse);

  const labStatusBadge = (st: LabStatus) => {
    if (st === 'viva') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
          <Sparkles className="h-3 w-3" /> Viva Ready
        </span>
      );
    }
    if (st === 'verified') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-400">
          <CheckCircle2 className="h-3 w-3" /> Verified
        </span>
      );
    }
    if (st === 'coded') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-400">
          <Code2 className="h-3 w-3" /> Coded
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/15 px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
        <Circle className="h-3 w-3" /> Pending
      </span>
    );
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
          Focus Timer & Practical Labs
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Auto-log focused Pomodoro sessions to your daily streak and track every experiment for your 3 lab courses (<span className="font-mono-num font-semibold text-[var(--text-primary)]">4.5</span> credits total).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Pomodoro Timer Card */}
        <div className="bento-card p-6 lg:col-span-5 flex flex-col items-center text-center">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-400">
            <Timer className="h-4 w-4" />
            Pomodoro Deep Focus
          </div>

          <div className="mb-4 flex flex-wrap justify-center gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => switchPreset(p.minutes)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  presetMinutes === p.minutes
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Circular Progress Ring */}
          <div className="relative flex items-center justify-center my-2">
            <svg width="210" height="210" className="-rotate-90">
              <circle
                cx="105"
                cy="105"
                r={ringR}
                stroke="var(--border-subtle)"
                strokeWidth="10"
                fill="none"
              />
              <circle
                cx="105"
                cy="105"
                r={ringR}
                stroke={activeCourse?.color || '#6366f1'}
                strokeWidth="10"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={ringC}
                strokeDashoffset={ringOffset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              {/* Steaming Coffee Cup SVG */}
              <svg width="42" height="36" viewBox="0 0 42 36" className="mb-1">
                <path
                  d="M14 10 C12 6, 16 4, 14 1"
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className={running ? 'steam-1' : 'opacity-30'}
                />
                <path
                  d="M21 10 C19 6, 23 4, 21 1"
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className={running ? 'steam-2' : 'opacity-30'}
                />
                <path
                  d="M28 10 C26 6, 30 4, 28 1"
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className={running ? 'steam-3' : 'opacity-30'}
                />
                <path
                  d="M10 14 H30 V24 C30 29 26 32 20 32 C14 32 10 29 10 24 Z"
                  fill="var(--accent-primary)"
                  fillOpacity="0.22"
                  stroke="var(--accent-primary)"
                  strokeWidth="1.8"
                />
                <path
                  d="M30 16 H33 C36 16 36 24 33 24 H30"
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="1.8"
                />
              </svg>
              <span className="font-mono-num text-4xl font-bold tracking-tight text-[var(--text-primary)]">
                {mm}:{ss}
              </span>
              <span className="mt-1 text-xs font-medium text-[var(--text-muted)]">
                {running ? 'Brewing focus…' : secondsLeft === 0 ? 'Session done!' : 'Ready'}
              </span>
            </div>
          </div>

          <div className="mt-3 w-full max-w-xs">
            <select
              value={focusCourse}
              onChange={(e) => setFocusCourse(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] outline-none"
            >
              {THEORY_COURSES.map((c) => (
                <option key={c.id} value={c.id}>
                  Studying: {c.code} — {c.shortTitle}
                </option>
              ))}
              {LAB_COURSES.map((c) => (
                <option key={c.id} value={c.id}>
                  Lab Prep: {c.code} — {c.shortTitle}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={() => {
                if (secondsLeft === 0) setSecondsLeft(presetMinutes * 60);
                setRunning((r) => !r);
              }}
              className="flex items-center gap-2 rounded-md btn-primary px-6 py-2 text-sm font-medium cursor-pointer"
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? 'Pause' : 'Start Focus'}
            </button>
            <button
              onClick={() => switchPreset(presetMinutes)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              title="Reset timer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              onClick={() => setCafeSound((v) => !v)}
              className={`rounded-xl border p-2.5 transition cursor-pointer ${
                cafeSound
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              title={cafeSound ? 'Mute Café Brown Noise' : 'Play Café Brown Noise'}
            >
              {cafeSound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>

          <button
            onClick={() => onCompletePomodoro(focusCourse, presetMinutes)}
            className="mt-3 text-[11px] font-medium text-emerald-400 hover:underline cursor-pointer"
          >
            Finished early? Click to log +{presetMinutes}m to streak
          </button>
        </div>

        {/* Practical Labs Tracker */}
        <div className="bento-card p-5 lg:col-span-7 flex flex-col">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-purple-400" />
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Lab Experiments & Viva Tracker
              </h2>
            </div>
            <span className="text-[11px] text-[var(--text-muted)]">
              Click status to cycle: Pending → Coded → Verified → Viva Ready
            </span>
          </div>

          <div className="mb-4 grid grid-cols-3 gap-2">
            {LAB_COURSES.map((lab) => {
              const exps = state.labs.filter((e) => e.courseId === lab.id);
              const done = exps.filter((e) => e.status === 'verified' || e.status === 'viva').length;
              const active = selectedLab === lab.id;
              return (
                <button
                  key={lab.id}
                  onClick={() => setSelectedLab(lab.id)}
                  className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                    active
                      ? 'border-transparent'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]'
                  }`}
                  style={
                    active
                      ? { backgroundColor: lab.accentBg, boxShadow: `0 0 0 1.5px ${lab.color}` }
                      : undefined
                  }
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-[11px] font-bold" style={{ color: lab.color }}>
                      {lab.code}
                    </span>
                    <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                      {lab.ltpc.c} cr
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-xs font-bold text-[var(--text-primary)]">
                    {lab.shortTitle}
                  </div>
                  <div className="mt-1 font-mono-num text-[10px] text-[var(--text-secondary)]">
                    {done}/{exps.length} done
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {labExperiments.map((exp) => (
              <div
                key={exp.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 transition hover:border-[var(--border-strong)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[var(--text-primary)]">
                      <span className="font-mono-num text-[var(--text-muted)] mr-1.5">#{exp.number}</span>
                      {exp.title}
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                      <span className="font-semibold text-amber-400">Viva tip:</span> {exp.vivaTip}
                    </p>
                  </div>
                  <button onClick={() => onCycleLabStatus(exp.id)} className="shrink-0 cursor-pointer">
                    {labStatusBadge(exp.status)}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
