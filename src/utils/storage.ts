import { AppState, CardSRS, DailyLog, GradeLetter, MindMapDoc, MindMapNode, TutorMode } from '../types';
import { GRADE_POINTS, INITIAL_LAB_EXPERIMENTS, CGPA_COURSES, getCourseById } from '../data/syllabus';

export const STORAGE_KEY = 'nexus-sem4-state-v1';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

export function getPastDaysISO(count: number): string[] {
  const result: string[] = [];
  const today = getTodayISO();
  for (let i = count - 1; i >= 0; i--) {
    result.push(addDaysISO(today, -i));
  }
  return result;
}

export function emptyDailyLog(): DailyLog {
  return {
    minutes: 0,
    topicsCompleted: 0,
    cardsReviewed: 0,
    quizzesTaken: 0,
    pomodoros: 0,
  };
}

export function createInitialState(): AppState {
  const today = getTodayISO();
  const defaultGrades: Record<string, GradeLetter> = {};
  for (const c of CGPA_COURSES) {
    defaultGrades[c.id] = c.id === 'ge2421' || c.type === 'lab' ? 'O' : 'A+';
  }

  return {
    settings: {
      studentName: 'Scholar',
      theme: 'dark',
      dailyGoalMinutes: 120,
      dailyGoalTopics: 4,
      prevCgpa: 8.6,
      prevCredits: 66,
      targetSemSgpa: 9.5,
      geminiApiKey: '',
      geminiModel: 'gemini-2.5-flash',
      includeDemoStreakHint: false,
    },
    topicStatus: {},
    unitNotes: {},
    dailyLogs: {
      [today]: emptyDailyLog(),
    },
    tasks: [
      {
        id: 'seed-t1',
        title: 'Revise IT2413 Web Essentials Unit I (4-credit top priority!)',
        courseId: 'it2413',
        priority: 'high',
        done: false,
        createdAt: today,
      },
      {
        id: 'seed-t2',
        title: 'Practice 10 spaced-repetition flashcards',
        priority: 'medium',
        done: false,
        createdAt: today,
      },
      {
        id: 'seed-t3',
        title: 'Master A* heuristic search trace (CS2C11 Unit I)',
        courseId: 'cs2c11',
        priority: 'high',
        done: false,
        createdAt: today,
      },
      {
        id: 'seed-t4',
        title: 'Take a quick 5-question OS Quiz (IT2C25)',
        courseId: 'it2c25',
        priority: 'low',
        done: false,
        createdAt: today,
      },
    ],
    cardSRS: {},
    customCards: [],
    customQuestions: [],
    quizHistory: [],
    grades: defaultGrades,
    labs: INITIAL_LAB_EXPERIMENTS,
    exams: [
      { id: 'ex-ia1', label: 'Internal Assessment I', date: addDaysISO(today, 38), target: 'Units I & II' },
      { id: 'ex-ia2', label: 'Internal Assessment II', date: addDaysISO(today, 76), target: 'Units III & IV' },
      { id: 'ex-model', label: 'Model Exam', date: addDaysISO(today, 108), target: 'Full Syllabus' },
      { id: 'ex-end', label: 'Sem IV End Exam', date: addDaysISO(today, 128), target: 'Full 22.5 Credits' },
    ],
    deadlines: [
      {
        id: 'dl-1',
        title: 'OOSE ARENA SRS Draft & Use Case Diagram',
        courseId: 'it2411',
        category: 'assignment',
        dueDate: addDaysISO(today, 9),
        priority: 'high',
        status: 'pending',
        notes: 'Draw actors, include/extend relationships neatly.',
      },
      {
        id: 'dl-2',
        title: 'OS Lab Record — Experiments 1 to 3',
        courseId: 'it2481',
        category: 'record',
        dueDate: addDaysISO(today, 14),
        priority: 'medium',
        status: 'in_progress',
        notes: 'CPU scheduling Gantt charts & output screenshots.',
      },
      {
        id: 'dl-3',
        title: 'Web Essentials Mini-Project Proposal',
        courseId: 'it2413',
        category: 'project',
        dueDate: addDaysISO(today, 22),
        priority: 'high',
        status: 'pending',
        notes: 'Angular + Node.js + MongoDB architecture.',
      },
    ],
    notes: [
      {
        id: 'note-1',
        title: 'IT2413 Web Essentials — Exam Strategy',
        courseId: 'it2413',
        tags: ['4-credit', 'high-priority'],
        pinned: true,
        updatedAt: Date.now(),
        content: `## Why Web Essentials Matters Most\nIT2413 carries **4.0 credits** — the highest weight in Semester IV.\n\n- **Unit I:** CSS3 Box Model, HTML5 semantic tags & HTTP/HTTPS cycle\n- **Unit II:** JavaScript RegEx form validation & event handling\n- **Unit III:** Angular components, directives & Custom Pipes\n- **Unit IV:** Node.js Event Loop & HTTP/HTTPS server code\n- **Unit V:** MongoDB CRUD commands + Node integration\n\n> Practice writing clean runnable snippets for Units II–V.`,
      },
      {
        id: 'note-2',
        title: 'OS Unit II — Key Formulas & Deadlock',
        courseId: 'it2c25',
        tags: ['formulas', 'ia1'],
        pinned: false,
        updatedAt: Date.now() - 86400000,
        content: `### CPU Scheduling Metrics\n- **Turnaround Time** = Completion Time − Arrival Time\n- **Waiting Time** = Turnaround Time − Burst Time\n\n### 4 Coffman Conditions for Deadlock\n1. Mutual Exclusion\n2. Hold and Wait\n3. No Preemption\n4. Circular Wait\n\n### Banker's Algorithm\n- \`Need = Max − Allocation\``,
      },
    ],
    savedDiagrams: [],
    chatHistory: [],
    subjectMinutes: {},
    mindMaps: [buildStarterMindMap('it2413')],
  };
}

const BRANCH_COLORS: MindMapNode['color'][] = ['blue', 'green', 'amber', 'violet', 'red'];

export function buildMindMapFromCourse(courseId: string): MindMapDoc {
  const course = getCourseById(courseId);
  if (!course) {
    return buildBlankMindMap('Untitled Mind Map');
  }

  const rootId = `n-${course.id}-root`;
  const nodes: MindMapNode[] = [
    {
      id: rootId,
      text: `${course.code} ${course.shortTitle}`,
      note: course.title,
      x: 0,
      y: 0,
      parentId: null,
      color: 'blue',
      shape: 'card',
    },
  ];

  const unitGapY = 230;
  const startUnitY = -((course.units.length - 1) * unitGapY) / 2;

  course.units.forEach((unit, uIdx) => {
    const unitNodeId = `n-${unit.id}`;
    const uY = startUnitY + uIdx * unitGapY;
    const branchColor = BRANCH_COLORS[uIdx % BRANCH_COLORS.length];

    nodes.push({
      id: unitNodeId,
      text: `U${unit.unitNumber}: ${unit.title}`,
      note: unit.examTips,
      x: 310,
      y: uY,
      parentId: rootId,
      color: branchColor,
      shape: 'card',
      collapsed: uIdx >= 2, // keep first 2 units expanded for a clean initial canvas
    });

    const topics = unit.topics.slice(0, 6);
    const tGap = 58;
    const startTY = uY - ((topics.length - 1) * tGap) / 2;
    topics.forEach((t, tIdx) => {
      nodes.push({
        id: `n-${t.id}`,
        text: t.title,
        x: 640,
        y: startTY + tIdx * tGap,
        parentId: unitNodeId,
        color: 'neutral',
        shape: 'pill',
      });
    });
  });

  return {
    id: `mm-${Date.now()}-${course.id}`,
    title: `${course.code} — ${course.shortTitle}`,
    courseId: course.id,
    updatedAt: Date.now(),
    nodes,
  };
}

export function buildMindMapFromUnit(courseId: string, unitNumber: number): MindMapDoc {
  const course = getCourseById(courseId);
  const unit = course?.units.find((u) => u.unitNumber === unitNumber);
  if (!course || !unit) return buildBlankMindMap('Unit Mind Map');

  const rootId = `n-${unit.id}-root`;
  const nodes: MindMapNode[] = [
    {
      id: rootId,
      text: `U${unit.unitNumber}: ${unit.title}`,
      note: `${course.code} ${course.shortTitle}\n${unit.examTips || ''}`.trim(),
      x: 0,
      y: 0,
      parentId: null,
      color: 'blue',
      shape: 'card',
    },
  ];

  const tGap = 72;
  const startY = -((unit.topics.length - 1) * tGap) / 2;
  unit.topics.forEach((t, idx) => {
    nodes.push({
      id: `n-${t.id}`,
      text: t.title,
      x: 340,
      y: startY + idx * tGap,
      parentId: rootId,
      color: BRANCH_COLORS[idx % BRANCH_COLORS.length],
      shape: 'card',
    });
  });

  return {
    id: `mm-${Date.now()}-${unit.id}`,
    title: `${course.code} U${unit.unitNumber} — ${unit.title}`,
    courseId: course.id,
    updatedAt: Date.now(),
    nodes,
  };
}

export function buildStarterMindMap(courseId: string): MindMapDoc {
  const doc = buildMindMapFromCourse(courseId);
  doc.id = 'mm-starter-web';
  return doc;
}

export function buildBlankMindMap(title: string): MindMapDoc {
  return {
    id: `mm-${Date.now()}`,
    title,
    updatedAt: Date.now(),
    nodes: [
      {
        id: `n-root-${Date.now()}`,
        text: 'Central Topic',
        note: 'Double-click any node to edit. Press Tab to add a child branch, Enter for a sibling.',
        x: 0,
        y: 0,
        parentId: null,
        color: 'blue',
        shape: 'card',
      },
    ],
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      grades: { ...base.grades, ...(parsed.grades || {}) },
      labs: parsed.labs && parsed.labs.length > 0 ? parsed.labs : base.labs,
      exams: parsed.exams && parsed.exams.length > 0 ? parsed.exams : base.exams,
      mindMaps: parsed.mindMaps && parsed.mindMaps.length > 0 ? parsed.mindMaps : base.mindMaps,
      deadlines: Array.isArray(parsed.deadlines) ? parsed.deadlines : base.deadlines,
      notes: Array.isArray(parsed.notes) && parsed.notes.length > 0 ? parsed.notes : base.notes,
      savedDiagrams: Array.isArray(parsed.savedDiagrams) ? parsed.savedDiagrams : [],
      customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [],
    };
  } catch {
    return createInitialState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors gracefully
  }
}

export function calculateStreak(logs: Record<string, DailyLog>): number {
  const today = getTodayISO();
  let streak = 0;
  let cursor = today;

  const isActive = (iso: string) => {
    const log = logs[iso];
    if (!log) return false;
    return log.minutes > 0 || log.topicsCompleted > 0 || log.cardsReviewed > 0 || log.quizzesTaken > 0;
  };

  // If today has no activity yet, check starting from yesterday so streak isn't prematurely broken
  if (!isActive(cursor)) {
    cursor = addDaysISO(today, -1);
  }

  for (let i = 0; i < 365; i++) {
    if (isActive(cursor)) {
      streak++;
      cursor = addDaysISO(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function calculateSGPA(grades: Record<string, GradeLetter>): {
  sgpa: number;
  totalCredits: number;
  totalPoints: number;
} {
  let totalCredits = 0;
  let totalPoints = 0;
  for (const course of CGPA_COURSES) {
    const grade = grades[course.id] || 'A+';
    const gp = GRADE_POINTS[grade] ?? 0;
    totalCredits += course.ltpc.c;
    totalPoints += gp * course.ltpc.c;
  }
  return {
    sgpa: totalCredits > 0 ? totalPoints / totalCredits : 0,
    totalCredits,
    totalPoints,
  };
}

// SM-2 Spaced Repetition Algorithm
// quality: 0 = Again, 1 = Hard, 2 = Good, 3 = Easy
export function reviewCardSM2(prev: CardSRS | undefined, quality: 0 | 1 | 2 | 3): CardSRS {
  const today = getTodayISO();
  let interval = prev?.interval ?? 0;
  let ease = prev?.ease ?? 2.5;
  let reps = prev?.reps ?? 0;

  if (quality === 0) {
    reps = 0;
    interval = 1;
    ease = Math.max(1.3, ease - 0.2);
  } else if (quality === 1) {
    reps = reps + 1;
    interval = reps === 1 ? 1 : Math.max(2, Math.round(interval * 1.2));
    ease = Math.max(1.3, ease - 0.14);
  } else if (quality === 2) {
    reps = reps + 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 4;
    else interval = Math.round(interval * ease);
  } else {
    reps = reps + 1;
    if (reps === 1) interval = 4;
    else interval = Math.round(interval * ease * 1.3);
    ease = Math.min(3.2, ease + 0.15);
  }

  return {
    interval,
    ease: Number(ease.toFixed(2)),
    reps,
    nextDue: addDaysISO(today, interval),
    lastReviewed: today,
  };
}

export function daysUntil(isoDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = isoDate.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const diff = target.getTime() - today.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export async function callGeminiTutor(params: {
  apiKey: string;
  model: string;
  systemContext: string;
  question: string;
  mode: TutorMode;
  sourceNotes?: string;
}): Promise<string> {
  const modeInstructions: Record<TutorMode, string> = {
    eli5: 'Explain simply with an intuitive analogy, crystal-clear bullet points, and one concrete IT example.',
    exam13:
      'Format as a scoring 13-mark Autonomous B.Tech university exam answer with: Definition, ASCII/Text Diagram suggestion, Detailed Numbered Points, Example/Case Study (ARENA if OOSE), Advantages & Disadvantages.',
    questions:
      'Generate 5 expected 2-mark questions (with short answers) and 3 high-probability 13-mark questions (with answer outlines).',
    code: 'Provide clean, well-commented code or pseudocode, a short step-by-step dry run trace, and time/space complexity.',
    socratic:
      'Act as a supportive Socratic tutor. Guide the student with 3 sharp thinking questions and wait for or evaluate their reasoning without dumping the entire solution immediately.',
  };

  const fullPrompt = `You are Nexus Sem4, an elite AI tutor for a 2nd-year B.Tech Information Technology (4th Semester, PSNACET Autonomous Reg 2022) student aiming for #1 CGPA.

Course Context:
${params.systemContext}

${params.sourceNotes?.trim() ? `Student's Pasted Source Notes (prioritize grounding in this):\n${params.sourceNotes.trim()}\n` : ''}

Tutor Mode Instruction:
${modeInstructions[params.mode]}

Student Question:
${params.question}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    params.model || 'gemini-2.5-flash'
  )}:generateContent?key=${encodeURIComponent(params.apiKey.trim())}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
      generationConfig: { temperature: 0.6, maxOutputTokens: 1600 },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API Error (${res.status}): ${errText.slice(0, 220)}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini returned an empty response.');
  return text;
}
