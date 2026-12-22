import React, { useRef, useState } from 'react';
import {
  KeyRound,
  Download,
  Upload,
  Trash2,
  Sun,
  Moon,
  Calendar,
  User,
  CheckCircle2,
} from 'lucide-react';
import { AppState, ExamMilestone } from '../types';

interface SettingsViewProps {
  state: AppState;
  onUpdateSettings: (partial: Partial<AppState['settings']>) => void;
  onUpdateExams: (exams: ExamMilestone[]) => void;
  onImportState: (next: AppState) => void;
  onResetAll: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  onUpdateSettings,
  onUpdateExams,
  onImportState,
  onResetAll,
}) => {
  const [statusMsg, setStatusMsg] = useState('');
  const [showKey, setShowKey] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const flash = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3000);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexus-sem4-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    flash('Backup exported as JSON!');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState;
        if (parsed && parsed.settings && parsed.topicStatus) {
          onImportState(parsed);
          flash('Backup restored successfully!');
        } else {
          flash('Invalid backup file format.');
        }
      } catch {
        flash('Could not parse JSON backup.');
      }
    };
    reader.readAsText(file);
  };

  const updateExam = (id: string, field: keyof ExamMilestone, value: string) => {
    onUpdateExams(state.exams.map((ex) => (ex.id === id ? { ...ex, [field]: value } : ex)));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
            Settings & AI Setup
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Personalize your goals, connect a live Gemini API key, and back up your entire semester progress.
          </p>
        </div>
        {statusMsg && (
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 text-xs font-semibold text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" /> {statusMsg}
          </div>
        )}
      </div>

      {/* Profile & Theme */}
      <div className="bento-card p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <User className="h-4 w-4 text-indigo-400" />
          Profile & Daily Targets
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="block text-xs text-[var(--text-secondary)]">
            Your Name
            <input
              value={state.settings.studentName}
              onChange={(e) => onUpdateSettings({ studentName: e.target.value })}
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-indigo-400"
            />
          </label>
          <label className="block text-xs text-[var(--text-secondary)]">
            Daily Goal (Minutes)
            <input
              type="number"
              min={15}
              max={720}
              value={state.settings.dailyGoalMinutes}
              onChange={(e) =>
                onUpdateSettings({ dailyGoalMinutes: Math.max(15, Number(e.target.value) || 60) })
              }
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 font-mono-num text-sm text-[var(--text-primary)] outline-none focus:border-indigo-400"
            />
          </label>
          <label className="block text-xs text-[var(--text-secondary)]">
            Daily Goal (Topics)
            <input
              type="number"
              min={1}
              max={30}
              value={state.settings.dailyGoalTopics}
              onChange={(e) =>
                onUpdateSettings({ dailyGoalTopics: Math.max(1, Number(e.target.value) || 3) })
              }
              className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 font-mono-num text-sm text-[var(--text-primary)] outline-none focus:border-indigo-400"
            />
          </label>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
          <span className="text-xs font-medium text-[var(--text-secondary)]">Appearance Theme</span>
          <div className="flex gap-2">
            <button
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                state.settings.theme === 'dark'
                  ? 'btn-primary'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              <Moon className="h-3.5 w-3.5" /> Dark Espresso
            </button>
            <button
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                state.settings.theme === 'light'
                  ? 'btn-primary'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              <Sun className="h-3.5 w-3.5" /> Oat Latte (Light)
            </button>
          </div>
        </div>
      </div>

      {/* Live Gemini AI Key */}
      <div className="bento-card p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <KeyRound className="h-4 w-4 text-amber-400" />
          Live Gemini AI Key (Optional)
        </div>
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          The app already works offline with built-in cheatsheets and 13-mark exam blueprints! To unlock <strong>live AI tutoring</strong> grounded in your syllabus and pasted notes, add a free API key from Google AI Studio. It is stored <strong>only in your browser’s localStorage</strong>.
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2 flex gap-2">
            <input
              type={showKey ? 'text' : 'password'}
              value={state.settings.geminiApiKey}
              onChange={(e) => onUpdateSettings({ geminiApiKey: e.target.value })}
              placeholder="AIza..."
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 font-mono-num text-xs text-[var(--text-primary)] outline-none focus:border-indigo-400"
            />
            <button
              type="button"
              onClick={() => setShowKey((s) => !s)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs text-[var(--text-secondary)] cursor-pointer"
            >
              {showKey ? 'Hide' : 'Show'}
            </button>
          </div>
          <select
            value={state.settings.geminiModel}
            onChange={(e) => onUpdateSettings({ geminiModel: e.target.value })}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
          >
            <option value="gemini-2.5-flash">gemini-2.5-flash (Fast)</option>
            <option value="gemini-2.5-pro">gemini-2.5-pro (Deep)</option>
            <option value="gemini-2.0-flash">gemini-2.0-flash</option>
          </select>
        </div>
      </div>

      {/* Exam Dates */}
      <div className="bento-card p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <Calendar className="h-4 w-4 text-cyan-400" />
          Exam Countdown Dates
        </div>
        <div className="space-y-2">
          {state.exams.map((ex) => (
            <div key={ex.id} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                value={ex.label}
                onChange={(e) => updateExam(ex.id, 'label', e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] outline-none"
              />
              <input
                value={ex.target}
                onChange={(e) => updateExam(ex.id, 'target', e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs text-[var(--text-secondary)] outline-none"
              />
              <input
                type="date"
                value={ex.date}
                onChange={(e) => updateExam(ex.id, 'date', e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 font-mono-num text-xs text-[var(--text-primary)] outline-none"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Backup / Restore / Reset */}
      <div className="bento-card p-5 space-y-3">
        <h2 className="text-sm font-bold text-[var(--text-primary)]">Data Backup & Reset</h2>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/25 cursor-pointer"
          >
            <Download className="h-4 w-4" /> Export Backup (JSON)
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <Upload className="h-4 w-4" /> Import Backup
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
          <button
            onClick={() => {
              if (window.confirm('Reset ALL progress, notes, custom cards, and logs?')) {
                onResetAll();
                flash('Workspace reset to fresh start.');
              }
            }}
            className="ml-auto inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/20 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" /> Reset All Data
          </button>
        </div>
      </div>
    </div>
  );
};
