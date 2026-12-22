export type TopicStatus = 'todo' | 'learning' | 'mastered';

export type NavTab =
  | 'dashboard'
  | 'syllabus'
  | 'tutor'
  | 'mindmap'
  | 'flashcards'
  | 'exams'
  | 'studio'
  | 'quiz'
  | 'pomodoro'
  | 'notes'
  | 'todos'
  | 'cgpa'
  | 'settings';

export type ThemeMode = 'dark' | 'light';

export type GradeLetter = 'O' | 'A+' | 'A' | 'B+' | 'B' | 'C' | 'U';

export type LabStatus = 'pending' | 'coded' | 'verified' | 'viva';

export interface SyllabusTopic {
  id: string;
  title: string;
}

export interface SyllabusUnit {
  id: string;
  unitNumber: number;
  title: string;
  hours: number;
  topics: SyllabusTopic[];
  examTips?: string;
}

export interface TextbookRef {
  title: string;
  authors: string;
  publisher: string;
}

export interface WebRef {
  label: string;
  url: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  shortTitle: string;
  category: 'PCC' | 'BSC' | 'EEC';
  type: 'theory' | 'lab' | 'optional';
  ltpc: { l: number; t: number; p: number; c: number };
  contactPeriods: number;
  includedInCGPA: boolean;
  color: string;
  accentBg: string;
  objectives: string[];
  outcomes?: string[];
  units: SyllabusUnit[];
  textbooks: TextbookRef[];
  webRefs?: WebRef[];
  note?: string;
}

export interface Flashcard {
  id: string;
  courseId: string;
  unitNumber: number;
  front: string;
  back: string;
  difficultyTag: '2-Mark' | 'Core' | 'Formula' | 'Code' | '13-Mark';
  isCustom?: boolean;
}

export interface CardSRS {
  interval: number; // days
  ease: number;
  reps: number;
  nextDue: string; // YYYY-MM-DD
  lastReviewed?: string;
}

export interface QuizQuestion {
  id: string;
  courseId: string;
  unitNumber: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  isCustom?: boolean;
}

export interface QuizAttempt {
  id: string;
  date: string;
  courseId: string; // 'all' or course.id
  score: number;
  total: number;
  accuracy: number;
  durationSec: number;
  weakUnits: string[];
}

export interface DailyTask {
  id: string;
  title: string;
  courseId?: string;
  priority: 'high' | 'medium' | 'low';
  dueDate?: string;
  done: boolean;
  createdAt: string;
}

export interface DeadlineItem {
  id: string;
  title: string;
  courseId?: string;
  category: 'assignment' | 'record' | 'project' | 'seminar' | 'viva' | 'other';
  dueDate: string; // YYYY-MM-DD
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'in_progress' | 'submitted';
  notes?: string;
}

export interface NoteDoc {
  id: string;
  title: string;
  courseId: string; // 'general' or course id
  content: string;
  tags: string[];
  pinned?: boolean;
  updatedAt: number;
}

export interface SavedDiagram {
  id: string;
  title: string;
  type: 'mermaid' | 'ai-image' | 'infographic';
  codeOrUrl: string;
  prompt?: string;
  courseId?: string;
  createdAt: number;
}

export interface DailyLog {
  minutes: number;
  topicsCompleted: number;
  cardsReviewed: number;
  quizzesTaken: number;
  pomodoros: number;
}

export interface LabExperiment {
  id: string;
  courseId: string;
  number: number;
  title: string;
  status: LabStatus;
  vivaTip: string;
}

export interface ExamMilestone {
  id: string;
  label: string;
  date: string; // YYYY-MM-DD
  target: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: TutorMode;
  courseId?: string;
  unitNumber?: number;
  source?: 'gemini' | 'offline';
  timestamp: number;
}

export type TutorMode =
  | 'eli5'
  | 'exam13'
  | 'questions'
  | 'code'
  | 'socratic';

export interface UserSettings {
  studentName: string;
  theme: ThemeMode;
  dailyGoalMinutes: number;
  dailyGoalTopics: number;
  prevCgpa: number;
  prevCredits: number;
  targetSemSgpa: number;
  geminiApiKey: string;
  geminiModel: string;
  includeDemoStreakHint: boolean;
}

export interface MindMapNode {
  id: string;
  text: string;
  note?: string;
  x: number;
  y: number;
  parentId: string | null;
  color: 'neutral' | 'blue' | 'green' | 'amber' | 'red' | 'violet';
  shape: 'card' | 'pill' | 'outline';
  collapsed?: boolean;
}

export interface MindMapDoc {
  id: string;
  title: string;
  courseId?: string;
  updatedAt: number;
  nodes: MindMapNode[];
}

export interface AppState {
  settings: UserSettings;
  topicStatus: Record<string, TopicStatus>;
  unitNotes: Record<string, string>;
  dailyLogs: Record<string, DailyLog>;
  tasks: DailyTask[];
  cardSRS: Record<string, CardSRS>;
  customCards: Flashcard[];
  customQuestions: QuizQuestion[];
  quizHistory: QuizAttempt[];
  grades: Record<string, GradeLetter>;
  labs: LabExperiment[];
  exams: ExamMilestone[];
  deadlines: DeadlineItem[];
  notes: NoteDoc[];
  savedDiagrams: SavedDiagram[];
  chatHistory: ChatMessage[];
  subjectMinutes: Record<string, number>;
  mindMaps: MindMapDoc[];
}
