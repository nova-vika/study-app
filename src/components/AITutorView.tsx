import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Send,
  FileText,
  Trash2,
  BookmarkPlus,
  Cpu,
  Wifi,
  Lightbulb,
  GraduationCap,
  HelpCircle,
  Code2,
  MessageSquareQuote,
  Loader2,
  Settings,
} from 'lucide-react';
import { AppState, ChatMessage, Flashcard, NavTab, TutorMode } from '../types';
import { THEORY_COURSES, getCourseById } from '../data/syllabus';
import { generateOfflineTutorReply } from '../data/offlineAiGuides';
import { callGeminiTutor } from '../utils/storage';
import { MarkdownText } from './MarkdownText';

interface AITutorViewProps {
  state: AppState;
  preset?: { courseId: string; unitNumber: number; question: string } | null;
  onClearPreset: () => void;
  onAddChatMessage: (msg: ChatMessage) => void;
  onClearChat: () => void;
  onSaveFlashcard: (card: Omit<Flashcard, 'id'>) => void;
  onNavigate: (tab: NavTab) => void;
  onLogStudyActivity: (minutes: number) => void;
}

const MODES: { id: TutorMode; label: string; icon: React.ComponentType<{ className?: string }>; desc: string }[] = [
  { id: 'eli5', label: 'Simple Guide', icon: Lightbulb, desc: 'Easy intuition + cheatsheet' },
  { id: 'exam13', label: '13-Mark Answer', icon: GraduationCap, desc: 'Full autonomous exam format' },
  { id: 'questions', label: 'Practice Qs', icon: HelpCircle, desc: '2-mark & 13-mark picks' },
  { id: 'code', label: 'Code / Trace', icon: Code2, desc: 'Syntax + dry-run walkthrough' },
  { id: 'socratic', label: 'Quiz Me', icon: MessageSquareQuote, desc: 'Active Socratic coaching' },
];

export const AITutorView: React.FC<AITutorViewProps> = ({
  state,
  preset,
  onClearPreset,
  onAddChatMessage,
  onClearChat,
  onSaveFlashcard,
  onNavigate,
  onLogStudyActivity,
}) => {
  const [courseId, setCourseId] = useState(preset?.courseId || 'it2413');
  const [unitNumber, setUnitNumber] = useState(preset?.unitNumber || 1);
  const [mode, setMode] = useState<TutorMode>('eli5');
  const [input, setInput] = useState(preset?.question || '');
  const [sourceNotes, setSourceNotes] = useState('');
  const [showSourcePanel, setShowSourcePanel] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (preset) {
      setCourseId(preset.courseId);
      setUnitNumber(preset.unitNumber);
      setInput(preset.question);
      onClearPreset();
    }
  }, [preset, onClearPreset]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.chatHistory.length, loading]);

  const course = getCourseById(courseId) || THEORY_COURSES[0];
  const unit = course.units.find((u) => u.unitNumber === unitNumber) || course.units[0];
  const savedUnitNote = unit ? state.unitNotes[unit.id] || '' : '';
  const hasGeminiKey = state.settings.geminiApiKey.trim().length > 10;

  const handleSend = async (customQuestion?: string) => {
    const q = (customQuestion ?? input).trim();
    if (!q || loading) return;

    setErrorMsg('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: q,
      mode,
      courseId,
      unitNumber,
      timestamp: Date.now(),
    };
    onAddChatMessage(userMsg);
    if (!customQuestion) setInput('');
    setLoading(true);
    onLogStudyActivity(5);

    const effectiveSource = [sourceNotes.trim(), savedUnitNote.trim()].filter(Boolean).join('\n\n');

    try {
      if (hasGeminiKey) {
        const systemContext = `Course: ${course.code} ${course.title} (${course.ltpc.c} credits)
Unit ${unit.unitNumber}: ${unit.title}
Topics: ${unit.topics.map((t) => t.title).join(', ')}`;
        const reply = await callGeminiTutor({
          apiKey: state.settings.geminiApiKey,
          model: state.settings.geminiModel,
          systemContext,
          question: q,
          mode,
          sourceNotes: effectiveSource,
        });
        onAddChatMessage({
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: reply,
          mode,
          courseId,
          unitNumber,
          source: 'gemini',
          timestamp: Date.now(),
        });
      } else {
        await new Promise((r) => setTimeout(r, 320));
        const res = generateOfflineTutorReply({
          question: q,
          courseId,
          unitNumber,
          mode,
          sourceNotes: effectiveSource,
        });
        onAddChatMessage({
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.content,
          mode,
          courseId,
          unitNumber,
          source: 'offline',
          timestamp: Date.now(),
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong.';
      setErrorMsg(`${msg} Falling back to Offline Study Engine.`);
      const res = generateOfflineTutorReply({
        question: q,
        courseId,
        unitNumber,
        mode,
        sourceNotes: effectiveSource,
      });
      onAddChatMessage({
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.content,
        mode,
        courseId,
        unitNumber,
        source: 'offline',
        timestamp: Date.now(),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAsCard = (msg: ChatMessage, prevUserMsg?: ChatMessage) => {
    const front = prevUserMsg?.content || `Key concept from ${course.code} Unit ${unitNumber}`;
    const back = msg.content.replace(/[#>*_`]/g, '').slice(0, 420);
    onSaveFlashcard({
      courseId: msg.courseId || courseId,
      unitNumber: msg.unitNumber || unitNumber,
      front,
      back,
      difficultyTag: msg.mode === 'exam13' ? '13-Mark' : msg.mode === 'code' ? 'Code' : 'Core',
      isCustom: true,
    });
    setSavedNoticeId(msg.id);
    setTimeout(() => setSavedNoticeId(null), 2000);
  };

  return (
    <div className="flex h-[calc(100vh-5.5rem)] lg:h-[calc(100vh-3rem)] flex-col gap-3 animate-fade-up">
      {/* Top Bar */}
      <div className="bento-card p-4 space-y-3 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent-primary)]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h1 className="font-display text-base font-semibold text-[var(--text-primary)] leading-tight">
                Study Tutor
              </h1>
              <p className="text-[11px] text-[var(--text-muted)]">
                Grounded in your syllabus and pasted notes
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onNavigate('settings')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold border cursor-pointer transition ${
                hasGeminiKey
                  ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-400'
                  : 'border-amber-500/30 bg-amber-500/15 text-amber-400 hover:bg-amber-500/25'
              }`}
            >
              {hasGeminiKey ? <Wifi className="h-3 w-3" /> : <Cpu className="h-3 w-3" />}
              {hasGeminiKey ? `Live Gemini (${state.settings.geminiModel})` : 'Smart Offline • Add Key'}
            </button>

            <button
              onClick={() => setShowSourcePanel((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer transition ${
                showSourcePanel || sourceNotes.trim()
                  ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Source Notes {sourceNotes.trim() ? '●' : ''}
            </button>

            {state.chatHistory.length > 0 && (
              <button
                onClick={onClearChat}
                className="rounded-xl border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:text-rose-400 hover:border-rose-500/30 cursor-pointer"
                title="Clear conversation"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Context Selectors & Modes */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={courseId}
            onChange={(e) => {
              setCourseId(e.target.value);
              setUnitNumber(1);
            }}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] outline-none"
          >
            {THEORY_COURSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.shortTitle}
              </option>
            ))}
          </select>

          <select
            value={unitNumber}
            onChange={(e) => setUnitNumber(Number(e.target.value))}
            className="max-w-[260px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-[var(--text-secondary)] outline-none"
          >
            {course.units.map((u) => (
              <option key={u.id} value={u.unitNumber}>
                Unit {u.unitNumber}: {u.title}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap gap-1.5 ml-auto">
            {MODES.map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  title={m.desc}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* NotebookLM Source Grounding Drawer */}
        {showSourcePanel && (
          <div className="rounded-xl border border-indigo-500/25 bg-[var(--bg-input)] p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-indigo-300">
                Paste Lecture Notes / PDF Excerpt (Source-Grounded Q&A)
              </span>
              {savedUnitNote && (
                <button
                  onClick={() => setSourceNotes(savedUnitNote)}
                  className="text-[11px] font-medium text-cyan-400 hover:underline cursor-pointer"
                >
                  Load saved Unit {unitNumber} notes
                </button>
              )}
            </div>
            <textarea
              value={sourceNotes}
              onChange={(e) => setSourceNotes(e.target.value)}
              rows={3}
              placeholder="Paste textbook paragraphs, slide bullet points, or class notes here so the AI grounds its explanation strictly in your syllabus..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 text-xs text-[var(--text-primary)] outline-none focus:border-indigo-400"
            />
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-300 flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button onClick={() => onNavigate('settings')} className="inline-flex items-center gap-1 font-semibold underline cursor-pointer">
            <Settings className="h-3 w-3" /> Check Key
          </button>
        </div>
      )}

      {/* Messages Area */}
      <div className="bento-card flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
        {state.chatHistory.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center py-6">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
              <Sparkles className="h-7 w-7" />
            </div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Ready to master {course.code} — Unit {unit.unitNumber}
            </h2>
            <p className="mt-1 max-w-md text-sm text-[var(--text-secondary)]">
              Pick a syllabus topic below or type any doubt. Switch modes for <strong className="text-[var(--text-primary)]">13-Mark answers</strong>, <strong className="text-[var(--text-primary)]">Practice Qs</strong>, or <strong className="text-[var(--text-primary)]">Code traces</strong>.
            </p>

            <div className="mt-5 flex max-w-2xl flex-wrap justify-center gap-2">
              {unit.topics.slice(0, 6).map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleSend(t.title)}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:border-indigo-500/40 hover:text-[var(--text-primary)] transition cursor-pointer"
                >
                  {t.title}
                </button>
              ))}
            </div>
          </div>
        ) : (
          state.chatHistory.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const prevUser =
              !isUser && idx > 0 && state.chatHistory[idx - 1]?.role === 'user'
                ? state.chatHistory[idx - 1]
                : undefined;
            const c = msg.courseId ? getCourseById(msg.courseId) : undefined;
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[92%] sm:max-w-[82%] rounded-xl px-4 py-3 ${
                    isUser
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  }`}
                >
                  {!isUser && (
                    <div className="mb-1.5 flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-1.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        <Sparkles className="h-3 w-3 text-indigo-400" />
                        <span>
                          {c?.code || 'SEM4'} U{msg.unitNumber || 1} •{' '}
                          {msg.source === 'gemini' ? 'Live Gemini' : 'Offline Study Engine'}
                        </span>
                      </div>
                      <button
                        onClick={() => handleSaveAsCard(msg, prevUser)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold text-amber-400 hover:bg-amber-500/15 transition cursor-pointer"
                      >
                        <BookmarkPlus className="h-3 w-3" />
                        {savedNoticeId === msg.id ? 'Saved!' : 'Save Card'}
                      </button>
                    </div>
                  )}

                  {isUser ? (
                    <p className="text-sm font-medium">{msg.content}</p>
                  ) : (
                    <MarkdownText content={msg.content} />
                  )}
                </div>
              </div>
            );
          })
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-xs text-[var(--text-secondary)]">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
              Thinking through {course.code} Unit {unit.unitNumber}...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Prompt Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="bento-card flex items-center gap-2 p-2.5 shrink-0"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask anything about ${course.code} Unit ${unitNumber} (${MODES.find((m) => m.id === mode)?.label})...`}
          className="flex-1 bg-transparent px-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="flex items-center gap-1.5 rounded-md btn-primary px-3.5 py-2 text-xs font-medium disabled:opacity-40 cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
          Send
        </button>
      </form>
    </div>
  );
};
