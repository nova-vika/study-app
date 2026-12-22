import { Flashcard, MindMapDoc, MindMapNode, QuizQuestion } from '../types';
import { getCourseById } from '../data/syllabus';

async function callGeminiRaw(apiKey: string, model: string, prompt: string, maxTokens = 1800): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model || 'gemini-2.5-flash'
  )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.65, maxOutputTokens: maxTokens },
    }),
  });
  if (!res.ok) throw new Error(`Gemini error ${res.status}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty AI response');
  return text;
}

function extractJSON<T>(raw: string): T | null {
  try {
    const cleaned = raw.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    return JSON.parse(cleaned) as T;
  } catch {
    const match = raw.match(/[\[{][\s\S]*[\]}]/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]) as T;
    } catch {
      return null;
    }
  }
}

/* 1. AI FLASHCARD GENERATOR */
export async function aiGenerateFlashcards(params: {
  topicOrNotes: string;
  courseId: string;
  unitNumber: number;
  count: number;
  apiKey: string;
  model: string;
}): Promise<{ cards: Omit<Flashcard, 'id'>[]; source: 'gemini' | 'smart' }> {
  const { topicOrNotes, courseId, unitNumber, count, apiKey, model } = params;
  const course = getCourseById(courseId);

  if (apiKey.trim().length > 10) {
    try {
      const prompt = `Generate exactly ${count} concise, high-yield college exam flashcards for B.Tech IT course "${
        course ? `${course.code} ${course.title}` : 'Semester IV'
      }" Unit ${unitNumber}.
Topic / Source Material:
${topicOrNotes}

Return ONLY a valid JSON array with objects: [{"front":"question","back":"clear short answer","difficultyTag":"2-Mark"|"Core"|"Formula"|"Code"|"13-Mark"}]`;
      const raw = await callGeminiRaw(apiKey, model, prompt);
      const parsed = extractJSON<Array<{ front: string; back: string; difficultyTag?: Flashcard['difficultyTag'] }>>(raw);
      if (parsed && parsed.length > 0) {
        return {
          source: 'gemini',
          cards: parsed.map((c) => ({
            courseId,
            unitNumber,
            front: String(c.front || '').trim(),
            back: String(c.back || '').trim(),
            difficultyTag: c.difficultyTag || 'Core',
            isCustom: true,
          })),
        };
      }
    } catch {
      // fall through cleanly to smart local generator
    }
  }

  // Zero-limit smart offline parser
  const lines = topicOrNotes
    .split(/[\n.;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 8);

  const generated: Omit<Flashcard, 'id'>[] = [];
  if (lines.length >= 2) {
    lines.slice(0, count).forEach((line) => {
      const colonIdx = line.indexOf(':');
      if (colonIdx > 2 && colonIdx < 50) {
        generated.push({
          courseId,
          unitNumber,
          front: `Explain: ${line.slice(0, colonIdx).trim()}`,
          back: line.slice(colonIdx + 1).trim(),
          difficultyTag: 'Core',
          isCustom: true,
        });
      } else {
        const words = line.split(/\s+/);
        const keyTerm = words.slice(0, Math.min(4, words.length)).join(' ');
        generated.push({
          courseId,
          unitNumber,
          front: `What should you remember about "${keyTerm}"?`,
          back: line,
          difficultyTag: '2-Mark',
          isCustom: true,
        });
      }
    });
  } else {
    const label = topicOrNotes.trim() || course?.shortTitle || 'this topic';
    const templates = [
      { front: `Define ${label} in 2 crisp lines.`, back: `State the core purpose, key property, and why ${label} is used in ${course?.shortTitle || 'IT systems'}.`, tag: '2-Mark' as const },
      { front: `List the key components / steps of ${label}.`, back: `Break ${label} into 3–5 logical stages (Input → Processing → Output) for full marks.`, tag: 'Core' as const },
      { front: `What are 2 advantages and 2 limitations of ${label}?`, back: `Pros: clarity, efficiency, modularity. Cons: overhead, edge-case handling, or setup cost.`, tag: 'Core' as const },
      { front: `Give a real-world application of ${label}.`, back: `${courseId === 'it2411' ? 'Apply directly to the ARENA tournament platform.' : `Connect ${label} to modern web, AI, OS, or data pipelines.`}`, tag: '13-Mark' as const },
      { front: `How would you sketch a diagram for ${label}?`, back: `Draw labeled boxes for each main entity with directional arrows showing data or control flow.`, tag: '13-Mark' as const },
    ];
    templates.slice(0, count).forEach((t) =>
      generated.push({ courseId, unitNumber, front: t.front, back: t.back, difficultyTag: t.tag, isCustom: true })
    );
  }

  return { cards: generated, source: 'smart' };
}

/* 2. AI MIND MAP GENERATOR */
export async function aiGenerateMindMap(params: {
  topic: string;
  courseId?: string;
  apiKey: string;
  model: string;
}): Promise<{ doc: MindMapDoc; source: 'gemini' | 'smart' }> {
  const { topic, courseId, apiKey, model } = params;
  const branchColors: MindMapNode['color'][] = ['blue', 'green', 'amber', 'violet', 'red'];

  if (apiKey.trim().length > 10) {
    try {
      const prompt = `Create a structured study mind map for the topic: "${topic}".
Return ONLY valid JSON:
{"root":"${topic}","branches":[{"title":"Subtopic","children":["Point 1","Point 2","Point 3"]}]}`;
      const raw = await callGeminiRaw(apiKey, model, prompt);
      const parsed = extractJSON<{ root: string; branches: { title: string; children: string[] }[] }>(raw);
      if (parsed?.branches?.length) {
        const rootId = `n-root-${Date.now()}`;
        const nodes: MindMapNode[] = [
          { id: rootId, text: parsed.root || topic, x: 0, y: 0, parentId: null, color: 'blue', shape: 'card' },
        ];
        const bGap = 210;
        const startY = -((parsed.branches.length - 1) * bGap) / 2;
        parsed.branches.forEach((b, bi) => {
          const bid = `n-b-${Date.now()}-${bi}`;
          const by = startY + bi * bGap;
          const color = branchColors[bi % branchColors.length];
          nodes.push({ id: bid, text: b.title, x: 310, y: by, parentId: rootId, color, shape: 'card' });
          const kids = b.children || [];
          const kGap = 58;
          const kyStart = by - ((kids.length - 1) * kGap) / 2;
          kids.forEach((k, ki) => {
            nodes.push({
              id: `n-k-${Date.now()}-${bi}-${ki}`,
              text: k,
              x: 620,
              y: kyStart + ki * kGap,
              parentId: bid,
              color: 'neutral',
              shape: 'pill',
            });
          });
        });
        return {
          source: 'gemini',
          doc: { id: `mm-${Date.now()}`, title: topic.slice(0, 42), courseId, updatedAt: Date.now(), nodes },
        };
      }
    } catch {
      // fall through
    }
  }

  // Zero-limit smart structured fallback
  const rootId = `n-root-${Date.now()}`;
  const branches = [
    { title: 'Core Definition', children: ['Purpose & Goal', 'Key Terminology', 'Why it matters'] },
    { title: 'Architecture / Flow', children: ['Inputs & Preconditions', 'Core Mechanism', 'Output / Result'] },
    { title: 'Examples & Use Cases', children: ['Real-World IT App', 'Textbook Case Study', 'Code / Diagram'] },
    { title: 'Exam Focus', children: ['2-Mark Definitions', '13-Mark Comparison', 'Pros & Limitations'] },
  ];
  const nodes: MindMapNode[] = [
    { id: rootId, text: topic.trim() || 'Study Topic', x: 0, y: 0, parentId: null, color: 'blue', shape: 'card' },
  ];
  const bGap = 200;
  const startY = -((branches.length - 1) * bGap) / 2;
  branches.forEach((b, bi) => {
    const bid = `n-b-${Date.now()}-${bi}`;
    const by = startY + bi * bGap;
    nodes.push({ id: bid, text: b.title, x: 300, y: by, parentId: rootId, color: branchColors[bi % branchColors.length], shape: 'card' });
    const kGap = 54;
    const kyStart = by - ((b.children.length - 1) * kGap) / 2;
    b.children.forEach((k, ki) => {
      nodes.push({ id: `n-k-${Date.now()}-${bi}-${ki}`, text: k, x: 600, y: kyStart + ki * kGap, parentId: bid, color: 'neutral', shape: 'pill' });
    });
  });

  return {
    source: 'smart',
    doc: { id: `mm-${Date.now()}`, title: topic.trim().slice(0, 42) || 'New Map', courseId, updatedAt: Date.now(), nodes },
  };
}

/* 3. AI MERMAID UML / FLOWCHART GENERATOR */
export async function aiGenerateMermaid(params: {
  promptText: string;
  diagramType: string;
  apiKey: string;
  model: string;
}): Promise<{ code: string; source: 'gemini' | 'smart' }> {
  const { promptText, diagramType, apiKey, model } = params;

  if (apiKey.trim().length > 10) {
    try {
      const prompt = `Generate valid, clean Mermaid.js code for a "${diagramType}" diagram about: "${promptText}".
Return ONLY raw Mermaid code without markdown fences, no commentary, no extra text. Keep labels short and syntactically valid.`;
      const raw = await callGeminiRaw(apiKey, model, prompt, 1200);
      const cleaned = raw.replace(/```mermaid\s*/gi, '').replace(/```\s*/g, '').trim();
      if (cleaned.length > 10) return { code: cleaned, source: 'gemini' };
    } catch {
      // fall through
    }
  }

  const label = promptText.trim() || 'System Process';
  const lower = label.toLowerCase();
  if (lower.includes('class') || diagramType === 'classDiagram') {
    return {
      source: 'smart',
      code: `classDiagram
  class User {
    +String id
    +String name
    +login()
    +logout()
  }
  class System {
    +String title
    +processRequest()
    +saveData()
  }
  class Record {
    +Date createdAt
    +validate()
  }
  User "1" --> "*" System : uses
  System "1" *-- "*" Record : manages`,
    };
  }
  if (lower.includes('sequence') || diagramType === 'sequenceDiagram') {
    return {
      source: 'smart',
      code: `sequenceDiagram
  actor Student
  participant UI as Web Client
  participant Server as Node.js API
  participant DB as MongoDB
  Student->>UI: Submit ${label.slice(0, 22)}
  UI->>Server: POST /api/request
  Server->>DB: Query / Insert Document
  DB-->>Server: Result JSON
  Server-->>UI: 200 OK Response
  UI-->>Student: Render Updated View`,
    };
  }
  if (lower.includes('state') || diagramType === 'stateDiagram-v2') {
    return {
      source: 'smart',
      code: `stateDiagram-v2
  [*] --> New
  New --> Ready : admitted
  Ready --> Running : dispatch
  Running --> Ready : interrupt / quantum
  Running --> Waiting : I/O wait
  Waiting --> Ready : I/O complete
  Running --> Terminated : exit
  Terminated --> [*]`,
    };
  }

  return {
    source: 'smart',
    code: `flowchart TD
  A["Start: ${label.slice(0, 32)}"] --> B["Gather Inputs / Requirements"]
  B --> C{"Validation OK?"}
  C -->|Yes| D["Core Processing Engine"]
  C -->|No| E["Handle Error & Retry"]
  E --> B
  D --> F["Store Output / State"]
  F --> G["Display Result & Monitor"]`,
  };
}

/* 4. AI CUSTOM QUIZ GENERATOR */
export async function aiGenerateQuizQuestions(params: {
  topicOrNotes: string;
  courseId: string;
  unitNumber: number;
  count: number;
  apiKey: string;
  model: string;
}): Promise<{ questions: QuizQuestion[]; source: 'gemini' | 'smart' }> {
  const { topicOrNotes, courseId, unitNumber, count, apiKey, model } = params;
  const course = getCourseById(courseId);

  if (apiKey.trim().length > 10) {
    try {
      const prompt = `Generate exactly ${count} multiple-choice questions for B.Tech IT course "${
        course ? `${course.code} ${course.title}` : 'Semester IV'
      }" Unit ${unitNumber}.
Topic/Notes: ${topicOrNotes}
Return ONLY a JSON array:
[{"question":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"..."}]`;
      const raw = await callGeminiRaw(apiKey, model, prompt);
      const parsed = extractJSON<
        Array<{ question: string; options: string[]; correctIndex: number; explanation: string }>
      >(raw);
      if (parsed?.length) {
        return {
          source: 'gemini',
          questions: parsed.map((q, idx) => ({
            id: `aiq-${Date.now()}-${idx}`,
            courseId,
            unitNumber,
            question: q.question,
            options: q.options.slice(0, 4),
            correctIndex: Math.min(3, Math.max(0, Number(q.correctIndex) || 0)),
            explanation: q.explanation || '',
            isCustom: true,
          })),
        };
      }
    } catch {
      // fall through
    }
  }

  return { questions: [], source: 'smart' };
}

/* 5. ZERO-KEY AI IMAGE URL (Pollinations.ai) */
export function buildPollinationsImageUrl(prompt: string, seed: number): string {
  const styled = `clean minimal educational technical diagram infographic about ${prompt}, warm espresso brown and cream paper aesthetic, clear boxes and arrows, textbook illustration style, high clarity`;
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(styled)}?width=1024&height=640&seed=${seed}&nologo=true`;
}

/* 6. NOTE SUMMARIZER */
export async function aiSummarizeNote(params: {
  title: string;
  content: string;
  apiKey: string;
  model: string;
}): Promise<string> {
  const { title, content, apiKey, model } = params;
  if (apiKey.trim().length > 10) {
    try {
      const raw = await callGeminiRaw(
        apiKey,
        model,
        `Summarize this student note concisely into bullet points with key definitions and exam tips:\n\nTitle: ${title}\n${content}`,
        800
      );
      return raw;
    } catch {
      // fall through
    }
  }
  const lines = content
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const picked = lines.slice(0, 5).map((l) => `- ${l.slice(0, 120)}${l.length > 120 ? '…' : ''}`);
  return `### Quick Summary — ${title}\n${picked.join('\n') || '- Add more note lines to generate a summary.'}\n\n*Tip: Add a free Gemini API key in Settings for deeper AI synthesis.*`;
}
