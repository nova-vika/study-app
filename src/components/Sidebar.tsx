import React from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Sparkles,
  Network,
  Layers,
  CalendarClock,
  GitFork,
  ClipboardCheck,
  Timer,
  FileText,
  CheckSquare,
  Settings,
  Coffee,
  Flame,
  Sun,
  Moon,
  Search,
} from 'lucide-react';
import { NavTab, ThemeMode } from '../types';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  streak: number;
  dueCardsCount: number;
  urgentDeadlinesCount: number;
  sgpa: number;
  onOpenSearch: () => void;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'syllabus', label: 'Syllabus Tracker', shortLabel: 'Syllabus', icon: BookOpen },
  { id: 'tutor', label: 'AI Tutor', shortLabel: 'Tutor', icon: Sparkles },
  { id: 'mindmap', label: 'Mind Map Generator', shortLabel: 'Maps', icon: Network },
  { id: 'flashcards', label: 'Flashcard Generator', shortLabel: 'Cards', icon: Layers },
  { id: 'exams', label: 'Exams & Deadlines', shortLabel: 'Exams', icon: CalendarClock },
  { id: 'studio', label: 'Visual Studio (UML/AI)', shortLabel: 'Studio', icon: GitFork },
  { id: 'quiz', label: 'Practice Quiz', shortLabel: 'Quiz', icon: ClipboardCheck },
  { id: 'pomodoro', label: 'Pomodoro Timer', shortLabel: 'Timer', icon: Timer },
  { id: 'notes', label: 'Notes', shortLabel: 'Notes', icon: FileText },
  { id: 'todos', label: 'To-Do List', shortLabel: 'To-Do', icon: CheckSquare },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  streak,
  dueCardsCount,
  urgentDeadlinesCount,
  sgpa,
  onOpenSearch,
}) => {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-3">
        {/* Coffee Brand */}
        <div className="mb-4 flex items-center gap-2.5 px-2 pt-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-[#fffaf3] shadow-sm">
            <Coffee className="h-4 w-4" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="font-display text-base font-semibold text-[var(--text-primary)] truncate">
              Roast & Study
            </div>
            <div className="text-[11px] text-[var(--text-muted)] truncate">
              B.Tech IT · Sem IV
            </div>
          </div>
        </div>

        {/* Search Trigger */}
        <button
          onClick={onOpenSearch}
          className="mb-3 flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            Search…
          </span>
          <kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1 py-0.5 font-mono-num text-[10px]">
            ⌘K
          </kbd>
        </button>

        {/* Exact 12 Nav Items */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto pr-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'flashcards' && dueCardsCount > 0 && (
                  <span className="font-mono-num text-[10px] font-semibold text-[var(--accent-amber)]">
                    {dueCardsCount}
                  </span>
                )}
                {item.id === 'exams' && urgentDeadlinesCount > 0 && (
                  <span className="rounded-full bg-[var(--accent-rose)]/20 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--accent-rose)]">
                    {urgentDeadlinesCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Stats + Coffee Roast Toggle */}
        <div className="mt-3 space-y-2 border-t border-[var(--border-subtle)] pt-3">
          <button
            onClick={() => onSelectTab('cgpa')}
            className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-xs hover:bg-[var(--bg-elevated)] transition cursor-pointer"
            title="Open CGPA Calculator"
          >
            <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
              <Flame className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
              <span className="font-mono-num font-semibold text-[var(--text-primary)]">{streak}d</span>
            </span>
            <span className="font-mono-num font-semibold text-[var(--accent-primary)]">
              {sgpa.toFixed(2)} SGPA →
            </span>
          </button>

          <button
            onClick={onToggleTheme}
            className="flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <span>{theme === 'dark' ? 'Oat Latte (Light)' : 'Dark Espresso'}</span>
            {theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Scrollable Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 glass-bar border-t px-1.5 py-1.5 flex items-center gap-1 overflow-x-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex shrink-0 flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[10px] font-medium transition ${
                active ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
