import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppState,
  ChatMessage,
  DailyLog,
  DailyTask,
  DeadlineItem,
  ExamMilestone,
  Flashcard,
  GradeLetter,
  LabStatus,
  MindMapDoc,
  NavTab,
  NoteDoc,
  QuizAttempt,
  QuizQuestion,
  SavedDiagram,
  TopicStatus,
} from './types';
import { SEED_FLASHCARDS } from './data/flashcards';
import {
  calculateSGPA,
  calculateStreak,
  createInitialState,
  daysUntil,
  emptyDailyLog,
  getTodayISO,
  loadState,
  reviewCardSM2,
  saveState,
} from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { CommandPalette } from './components/CommandPalette';
import { DashboardView } from './components/DashboardView';
import { SyllabusView } from './components/SyllabusView';
import { MindMapView } from './components/MindMapView';
import { AITutorView } from './components/AITutorView';
import { FlashcardsView } from './components/FlashcardsView';
import { ExamsDeadlinesView } from './components/ExamsDeadlinesView';
import { VisualStudioView } from './components/VisualStudioView';
import { QuizView } from './components/QuizView';
import { CGPAPlannerView } from './components/CGPAPlannerView';
import { FocusLabsView } from './components/FocusLabsView';
import { NotesView } from './components/NotesView';
import { TodoView } from './components/TodoView';
import { SettingsView } from './components/SettingsView';

function bumpTodayLog(prev: Record<string, DailyLog>, delta: Partial<DailyLog>): Record<string, DailyLog> {
  const today = getTodayISO();
  const current = prev[today] || emptyDailyLog();
  return {
    ...prev,
    [today]: {
      minutes: Math.max(0, current.minutes + (delta.minutes || 0)),
      topicsCompleted: Math.max(0, current.topicsCompleted + (delta.topicsCompleted || 0)),
      cardsReviewed: Math.max(0, current.cardsReviewed + (delta.cardsReviewed || 0)),
      quizzesTaken: Math.max(0, current.quizzesTaken + (delta.quizzesTaken || 0)),
      pomodoros: Math.max(0, current.pomodoros + (delta.pomodoros || 0)),
    },
  };
}

export function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [searchOpen, setSearchOpen] = useState(false);
  const [syllabusTarget, setSyllabusTarget] = useState<{ courseId: string; unitNumber?: number } | null>(null);
  const [tutorPreset, setTutorPreset] = useState<{ courseId: string; unitNumber: number; question: string } | null>(null);
  const [mindMapPreset, setMindMapPreset] = useState<{ courseId: string; unitNumber?: number; topic?: string } | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
  }, [state.settings.theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const streak = useMemo(() => calculateStreak(state.dailyLogs), [state.dailyLogs]);
  const { sgpa } = useMemo(() => calculateSGPA(state.grades), [state.grades]);
  const dueCardsCount = useMemo(() => {
    const today = getTodayISO();
    const all = [...state.customCards, ...SEED_FLASHCARDS];
    return all.filter((c) => {
      const srs = state.cardSRS[c.id];
      return !srs || srs.nextDue <= today;
    }).length;
  }, [state.customCards, state.cardSRS]);

  const urgentDeadlinesCount = useMemo(
    () => state.deadlines.filter((d) => d.status !== 'submitted' && daysUntil(d.dueDate) <= 7).length,
    [state.deadlines]
  );

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  const handleOpenSyllabus = (courseId: string, unitNumber?: number) => {
    setSyllabusTarget({ courseId, unitNumber });
    setActiveTab('syllabus');
  };

  const handleAskTutor = (courseId: string, unitNumber: number, question: string) => {
    setTutorPreset({ courseId, unitNumber, question });
    setActiveTab('tutor');
  };

  const handleOpenMindMap = (courseId: string, unitNumber?: number) => {
    setMindMapPreset({ courseId, unitNumber });
    setActiveTab('mindmap');
  };

  const handleGenerateMindMapTopic = (topic: string, courseId?: string) => {
    setMindMapPreset({ courseId: courseId || '', topic });
    setActiveTab('mindmap');
  };

  const handleSaveMindMaps = useCallback((mindMaps: MindMapDoc[]) => {
    setState((prev) => ({ ...prev, mindMaps }));
  }, []);

  const handleCycleTopicStatus = (topicId: string) => {
    setState((prev) => {
      const cur = prev.topicStatus[topicId] || 'todo';
      const next: TopicStatus =
        cur === 'todo' ? 'learning' : cur === 'learning' ? 'mastered' : 'todo';
      const deltaTopics = next === 'mastered' ? 1 : cur === 'mastered' ? -1 : 0;
      return {
        ...prev,
        topicStatus: { ...prev.topicStatus, [topicId]: next },
        dailyLogs: deltaTopics !== 0 ? bumpTodayLog(prev.dailyLogs, { topicsCompleted: deltaTopics }) : prev.dailyLogs,
      };
    });
  };

  const handleMarkUnitAll = (topicIds: string[], status: TopicStatus) => {
    setState((prev) => {
      const nextMap = { ...prev.topicStatus };
      let added = 0;
      for (const id of topicIds) {
        const cur = nextMap[id] || 'todo';
        if (status === 'mastered' && cur !== 'mastered') added++;
        nextMap[id] = status;
      }
      return {
        ...prev,
        topicStatus: nextMap,
        dailyLogs: added > 0 ? bumpTodayLog(prev.dailyLogs, { topicsCompleted: added }) : prev.dailyLogs,
      };
    });
  };

  const handleUpdateUnitNote = (unitId: string, note: string) => {
    setState((prev) => ({
      ...prev,
      unitNotes: { ...prev.unitNotes, [unitId]: note },
    }));
  };

  const handleQuickAddMinutes = useCallback((minutes: number) => {
    setState((prev) => ({
      ...prev,
      dailyLogs: bumpTodayLog(prev.dailyLogs, { minutes }),
    }));
  }, []);

  const handleCompletePomodoro = useCallback((courseId: string, minutes: number) => {
    setState((prev) => ({
      ...prev,
      dailyLogs: bumpTodayLog(prev.dailyLogs, { minutes, pomodoros: 1 }),
      subjectMinutes: {
        ...prev.subjectMinutes,
        [courseId]: (prev.subjectMinutes[courseId] || 0) + minutes,
      },
    }));
  }, []);

  const handleToggleTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }));
  };

  const handleAddTask = (task: Omit<DailyTask, 'id' | 'createdAt' | 'done'>) => {
    const newTask: DailyTask = {
      ...task,
      id: `task-${Date.now()}`,
      done: false,
      createdAt: getTodayISO(),
    };
    setState((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
  };

  const handleDeleteTask = (id: string) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
  };

  const handleClearCompletedTasks = () => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => !t.done) }));
  };

  const handleAddChatMessage = (msg: ChatMessage) => {
    setState((prev) => ({ ...prev, chatHistory: [...prev.chatHistory.slice(-40), msg] }));
  };

  const handleClearChat = () => {
    setState((prev) => ({ ...prev, chatHistory: [] }));
  };

  const handleReviewCard = (cardId: string, quality: 0 | 1 | 2 | 3) => {
    setState((prev) => ({
      ...prev,
      cardSRS: {
        ...prev.cardSRS,
        [cardId]: reviewCardSM2(prev.cardSRS[cardId], quality),
      },
      dailyLogs: bumpTodayLog(prev.dailyLogs, { cardsReviewed: 1, minutes: 1 }),
    }));
  };

  const handleCreateCard = (card: Omit<Flashcard, 'id'>) => {
    const newCard: Flashcard = { ...card, id: `custom-${Date.now()}`, isCustom: true };
    setState((prev) => ({ ...prev, customCards: [newCard, ...prev.customCards] }));
  };

  const handleAddManyCards = (cards: Omit<Flashcard, 'id'>[]) => {
    const stamped: Flashcard[] = cards.map((c, idx) => ({
      ...c,
      id: `custom-${Date.now()}-${idx}`,
      isCustom: true,
    }));
    setState((prev) => ({ ...prev, customCards: [...stamped, ...prev.customCards] }));
  };

  const handleDeleteCustomCard = (cardId: string) => {
    setState((prev) => ({
      ...prev,
      customCards: prev.customCards.filter((c) => c.id !== cardId),
    }));
  };

  const handleSaveQuizAttempt = (attempt: QuizAttempt) => {
    setState((prev) => ({
      ...prev,
      quizHistory: [attempt, ...prev.quizHistory].slice(0, 30),
      dailyLogs: bumpTodayLog(prev.dailyLogs, {
        quizzesTaken: 1,
        minutes: Math.max(2, Math.round(attempt.durationSec / 60)),
      }),
    }));
  };

  const handleAddCustomQuestions = (qs: QuizQuestion[]) => {
    setState((prev) => ({ ...prev, customQuestions: [...qs, ...prev.customQuestions].slice(0, 80) }));
  };

  const handleUpdateGrade = (courseId: string, grade: GradeLetter) => {
    setState((prev) => ({
      ...prev,
      grades: { ...prev.grades, [courseId]: grade },
    }));
  };

  const handleSetAllGrades = (grades: Record<string, GradeLetter>) => {
    setState((prev) => ({ ...prev, grades }));
  };

  const handleCycleLabStatus = (labId: string) => {
    const order: LabStatus[] = ['pending', 'coded', 'verified', 'viva'];
    setState((prev) => ({
      ...prev,
      labs: prev.labs.map((l) => {
        if (l.id !== labId) return l;
        const next = order[(order.indexOf(l.status) + 1) % order.length];
        return { ...l, status: next };
      }),
    }));
  };

  const handleUpdateSettings = (partial: Partial<AppState['settings']>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const handleUpdateExams = (exams: ExamMilestone[]) => {
    setState((prev) => ({ ...prev, exams }));
  };

  const handleSaveDeadlines = (deadlines: DeadlineItem[]) => {
    setState((prev) => ({ ...prev, deadlines }));
  };

  const handleSaveNotes = (notes: NoteDoc[]) => {
    setState((prev) => ({ ...prev, notes }));
  };

  const handleSaveDiagram = (diagram: SavedDiagram) => {
    setState((prev) => ({ ...prev, savedDiagrams: [diagram, ...prev.savedDiagrams].slice(0, 40) }));
  };

  const handleDeleteDiagram = (id: string) => {
    setState((prev) => ({ ...prev, savedDiagrams: prev.savedDiagrams.filter((d) => d.id !== id) }));
  };

  const isFullHeightCanvas = activeTab === 'mindmap' || activeTab === 'notes';

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--bg-base)] ambient-bg">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        theme={state.settings.theme}
        onToggleTheme={toggleTheme}
        streak={streak}
        dueCardsCount={dueCardsCount}
        urgentDeadlinesCount={urgentDeadlinesCount}
        sgpa={sgpa}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <main
        className={`flex-1 overflow-y-auto ${
          activeTab === 'mindmap'
            ? 'p-2 sm:p-3 pb-16 lg:pb-3'
            : isFullHeightCanvas
            ? 'px-4 py-4 pb-20 sm:px-6 lg:px-7 lg:pb-4'
            : 'px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:pb-8'
        }`}
      >
        <div className={activeTab === 'mindmap' ? 'h-full w-full' : 'mx-auto max-w-6xl'}>
          {activeTab === 'dashboard' && (
            <DashboardView
              state={state}
              dueCardsCount={dueCardsCount}
              onNavigate={setActiveTab}
              onQuickAddMinutes={handleQuickAddMinutes}
              onToggleTask={handleToggleTask}
              onAddTask={handleAddTask}
              onDeleteTask={handleDeleteTask}
              onAskTutor={handleAskTutor}
              onOpenSyllabusCourse={handleOpenSyllabus}
              onOpenMindMapCourse={handleOpenMindMap}
            />
          )}

          {activeTab === 'syllabus' && (
            <SyllabusView
              state={state}
              initialCourseId={syllabusTarget?.courseId}
              initialUnitNumber={syllabusTarget?.unitNumber}
              onCycleTopicStatus={handleCycleTopicStatus}
              onMarkUnitAll={handleMarkUnitAll}
              onUpdateUnitNote={handleUpdateUnitNote}
              onAskTutor={handleAskTutor}
              onOpenMindMap={handleOpenMindMap}
            />
          )}

          {activeTab === 'tutor' && (
            <AITutorView
              state={state}
              preset={tutorPreset}
              onClearPreset={() => setTutorPreset(null)}
              onAddChatMessage={handleAddChatMessage}
              onClearChat={handleClearChat}
              onSaveFlashcard={handleCreateCard}
              onNavigate={setActiveTab}
              onLogStudyActivity={handleQuickAddMinutes}
            />
          )}

          {activeTab === 'mindmap' && (
            <MindMapView
              state={state}
              preset={mindMapPreset}
              onClearPreset={() => setMindMapPreset(null)}
              onSaveMindMaps={handleSaveMindMaps}
              onAskTutor={handleAskTutor}
            />
          )}

          {activeTab === 'flashcards' && (
            <FlashcardsView
              state={state}
              onReviewCard={handleReviewCard}
              onCreateCard={handleCreateCard}
              onAddManyCards={handleAddManyCards}
              onDeleteCustomCard={handleDeleteCustomCard}
            />
          )}

          {activeTab === 'exams' && (
            <ExamsDeadlinesView
              state={state}
              onUpdateExams={handleUpdateExams}
              onSaveDeadlines={handleSaveDeadlines}
            />
          )}

          {activeTab === 'studio' && (
            <VisualStudioView
              state={state}
              onSaveDiagram={handleSaveDiagram}
              onDeleteDiagram={handleDeleteDiagram}
            />
          )}

          {activeTab === 'quiz' && (
            <QuizView
              state={state}
              onSaveAttempt={handleSaveQuizAttempt}
              onAddCustomQuestions={handleAddCustomQuestions}
              onOpenSyllabusUnit={handleOpenSyllabus}
            />
          )}

          {activeTab === 'pomodoro' && (
            <FocusLabsView
              state={state}
              onCompletePomodoro={handleCompletePomodoro}
              onCycleLabStatus={handleCycleLabStatus}
            />
          )}

          {activeTab === 'notes' && (
            <NotesView
              state={state}
              onSaveNotes={handleSaveNotes}
              onAddFlashcards={handleAddManyCards}
              onGenerateMindMapFromTopic={handleGenerateMindMapTopic}
            />
          )}

          {activeTab === 'todos' && (
            <TodoView
              state={state}
              onToggleTask={handleToggleTask}
              onAddTask={handleAddTask}
              onDeleteTask={handleDeleteTask}
              onClearCompleted={handleClearCompletedTasks}
            />
          )}

          {activeTab === 'cgpa' && (
            <CGPAPlannerView
              state={state}
              onUpdateGrade={handleUpdateGrade}
              onSetAllGrades={handleSetAllGrades}
              onUpdateSettings={handleUpdateSettings}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              state={state}
              onUpdateSettings={handleUpdateSettings}
              onUpdateExams={handleUpdateExams}
              onImportState={(next) => setState(next)}
              onResetAll={() => setState(createInitialState())}
            />
          )}
        </div>
      </main>

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onJumpToTopic={handleOpenSyllabus}
        onAskTutor={handleAskTutor}
        onNavigate={setActiveTab}
      />
    </div>
  );
}

export default App;
