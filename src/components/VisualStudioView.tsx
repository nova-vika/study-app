import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import {
  Sparkles,
  Download,
  Copy,
  Check,
  Image as ImageIcon,
  GitFork,
  Loader2,
  BookmarkPlus,
  Trash2,
  RefreshCw,
  LayoutTemplate,
} from 'lucide-react';
import { AppState, SavedDiagram } from '../types';
import { THEORY_COURSES } from '../data/syllabus';
import { aiGenerateMermaid, buildPollinationsImageUrl } from '../utils/aiGenerators';

interface VisualStudioViewProps {
  state: AppState;
  onSaveDiagram: (diagram: SavedDiagram) => void;
  onDeleteDiagram: (id: string) => void;
}

const MERMAID_TEMPLATES: { label: string; course: string; type: string; code: string }[] = [
  {
    label: 'ARENA Class Diagram',
    course: 'IT2411',
    type: 'classDiagram',
    code: `classDiagram
  class User {
    +String userId
    +String name
    +String email
    +login()
  }
  class Organizer {
    +createLeague()
    +scheduleMatch()
  }
  class Player {
    +registerTournament()
    +viewScore()
  }
  class Tournament {
    +String title
    +Date startDate
    +start()
  }
  class Match {
    +String status
    +recordResult()
  }
  User <|-- Organizer
  User <|-- Player
  Organizer "1" --> "*" Tournament : manages
  Tournament "1" *-- "*" Match : contains
  Player "*" -- "*" Tournament : joins`,
  },
  {
    label: 'ARENA Sequence',
    course: 'IT2411',
    type: 'sequenceDiagram',
    code: `sequenceDiagram
  actor Player
  participant UI as ARENA Portal
  participant Ctrl as TournamentController
  participant DB as Database
  Player->>UI: Click Join Tournament
  UI->>Ctrl: register(playerId, tournId)
  Ctrl->>DB: Check slots available
  DB-->>Ctrl: Slots OK
  Ctrl->>DB: Save registration
  DB-->>Ctrl: Confirmed
  Ctrl-->>UI: Registration Receipt
  UI-->>Player: Show Confirmed Status`,
  },
  {
    label: 'OS Process States',
    course: 'IT2C25',
    type: 'stateDiagram-v2',
    code: `stateDiagram-v2
  [*] --> New
  New --> Ready : Admitted
  Ready --> Running : Scheduler Dispatch
  Running --> Ready : Interrupt / Time Quantum
  Running --> Waiting : I/O or Event Wait
  Waiting --> Ready : I/O Completion
  Running --> Terminated : Exit
  Terminated --> [*]`,
  },
  {
    label: 'DevOps CI/CD Pipeline',
    course: 'IT2411',
    type: 'flowchart LR',
    code: `flowchart LR
  A[Code Commit] --> B[CI Build]
  B --> C[Unit Tests]
  C --> D[Integration Tests]
  D --> E[Artifact Registry]
  E --> F[Staging Deploy]
  F --> G[Prod Release]
  G --> H[Monitor & Feedback]`,
  },
  {
    label: 'Node.js Event Loop',
    course: 'IT2413',
    type: 'flowchart TD',
    code: `flowchart TD
  A["Incoming Client Requests"] --> B["Single-Threaded Event Loop"]
  B --> C{"Non-Blocking?"}
  C -->|Yes| D["Send Immediate Response"]
  C -->|No / Heavy I/O| E["Delegate to libuv Worker Pool"]
  E --> F["Callback Queue"]
  F --> B`,
  },
  {
    label: 'ML Training Pipeline',
    course: 'CS2C11',
    type: 'flowchart LR',
    code: `flowchart LR
  A[Raw Dataset] --> B[Clean & Preprocess]
  B --> C[Train / Test Split]
  C --> D[Train Model]
  D --> E[Evaluate Metrics]
  E -->|Tune| D
  E -->|Good| F[Deploy Prediction API]`,
  },
  {
    label: 'Data Science Lifecycle',
    course: 'CS2C14',
    type: 'flowchart TD',
    code: `flowchart TD
  S1["1. Define Research Goal"] --> S2["2. Retrieve Data"]
  S2 --> S3["3. Data Preparation"]
  S3 --> S4["4. Exploratory Data Analysis"]
  S4 --> S5["5. Build & Validate Model"]
  S5 --> S6["6. Present & Deploy App"]`,
  },
  {
    label: 'Circular Economy',
    course: 'GE2421',
    type: 'flowchart LR',
    code: `flowchart LR
  A[Design] --> B[Produce]
  B --> C[Use]
  C --> D[Repair & Reuse]
  D --> C
  D --> E[Recycle Material]
  E --> A`,
  },
];

function buildOfflineInfographicSVG(title: string, steps: string[], isDark: boolean): string {
  const bg = isDark ? '#1a130e' : '#faf4ec';
  const cardBg = isDark ? '#261b14' : '#ffffff';
  const accent = isDark ? '#c98a4b' : '#8b5628';
  const textPrimary = isDark ? '#f5ede4' : '#2a1c13';
  const textMuted = isDark ? '#b59d88' : '#735946';

  const safeSteps = steps.length > 0 ? steps.slice(0, 4) : ['Core Concept', 'Mechanism', 'Example', 'Exam Summary'];
  const cardW = 195;
  const gap = 22;
  const totalW = safeSteps.length * cardW + (safeSteps.length - 1) * gap;
  const startX = (920 - totalW) / 2;

  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const boxes = safeSteps
    .map((st, i) => {
      const x = startX + i * (cardW + gap);
      const arrow =
        i < safeSteps.length - 1
          ? `<path d="M ${x + cardW + 3} 255 L ${x + cardW + gap - 3} 255" stroke="${accent}" stroke-width="2.5" marker-end="url(#arrow)" />`
          : '';
      const words = st.trim().split(/\s+/);
      const line1 = esc(words.slice(0, 3).join(' '));
      const line2 = esc(words.slice(3, 6).join(' '));
      return `<g>
        <rect x="${x}" y="170" width="${cardW}" height="170" rx="16" fill="${cardBg}" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.5" />
        <circle cx="${x + 32}" cy="204" r="14" fill="${accent}" />
        <text x="${x + 32}" y="209" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700" fill="#fffaf3">${i + 1}</text>
        <text x="${x + 20}" y="254" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="600" fill="${textPrimary}">${line1}</text>
        <text x="${x + 20}" y="278" font-family="Inter, Arial, sans-serif" font-size="14" fill="${textMuted}">${line2}</text>
      </g>${arrow}`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="920" height="460" viewBox="0 0 920 460">
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="${accent}" />
    </marker>
  </defs>
  <rect width="920" height="460" rx="20" fill="${bg}" />
  <rect x="24" y="24" width="872" height="412" rx="14" fill="none" stroke="${accent}" stroke-opacity="0.18" />
  <text x="460" y="88" text-anchor="middle" font-family="Georgia, serif" font-size="30" font-weight="700" fill="${textPrimary}">${esc(title.slice(0, 42))}</text>
  <text x="460" y="118" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="13" fill="${textMuted}">Semester IV Visual Study Sheet</text>
  ${boxes}
  <text x="460" y="400" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="${textMuted}">ROAST &amp; STUDY · VISUAL DIAGRAM STUDIO</text>
</svg>`;
}

export const VisualStudioView: React.FC<VisualStudioViewProps> = ({
  state,
  onSaveDiagram,
  onDeleteDiagram,
}) => {
  const [subTab, setSubTab] = useState<'mermaid' | 'image'>('mermaid');

  // Mermaid State
  const [diagramTitle, setDiagramTitle] = useState('ARENA Class Diagram');
  const [diagramType, setDiagramType] = useState('classDiagram');
  const [code, setCode] = useState(MERMAID_TEMPLATES[0].code);
  const [renderedSvg, setRenderedSvg] = useState('');
  const [mermaidErr, setMermaidErr] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [genLoading, setGenLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedToast, setSavedToast] = useState('');
  const renderCounter = useRef(0);

  // Image Studio State
  const [imgPrompt, setImgPrompt] = useState('Operating System Memory Paging & TLB Lookup Architecture');
  const [imgPoints, setImgPoints] = useState('Logical Address, Page Table Lookup, Physical Frame, TLB Cache Hit');
  const [imgSeed, setImgSeed] = useState(42);
  const [imgMode, setImgMode] = useState<'ai-web' | 'infographic'>('infographic');
  const [generatedUrl, setGeneratedUrl] = useState<string>('');
  const [imgLoading, setImgLoading] = useState(false);

  const isDark = state.settings.theme === 'dark';

  // Render Mermaid whenever code or theme changes
  useEffect(() => {
    let cancelled = false;
    const renderDiagram = async () => {
      try {
        mermaid.initialize({
          startOnLoad: false,
          theme: isDark ? 'dark' : 'default',
          securityLevel: 'loose',
          themeVariables: isDark
            ? {
                background: '#150f0c',
                primaryColor: '#3a271b',
                primaryBorderColor: '#c98a4b',
                primaryTextColor: '#f5ede4',
                lineColor: '#c98a4b',
                secondaryColor: '#261c15',
                tertiaryColor: '#1f1712',
              }
            : {
                background: '#fffcf7',
                primaryColor: '#f1e4d3',
                primaryBorderColor: '#8b5628',
                primaryTextColor: '#2a1c13',
                lineColor: '#8b5628',
              },
        });
        const id = `mmd-${++renderCounter.current}`;
        const { svg } = await mermaid.render(id, code.trim());
        if (!cancelled) {
          setRenderedSvg(svg);
          setMermaidErr('');
        }
      } catch (e) {
        if (!cancelled) {
          setMermaidErr(e instanceof Error ? e.message.slice(0, 180) : 'Invalid Mermaid syntax');
        }
      }
    };
    const timer = setTimeout(renderDiagram, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [code, isDark]);

  const toast = (msg: string) => {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(''), 2200);
  };

  const handleAIGenerateMermaid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || genLoading) return;
    setGenLoading(true);
    try {
      const res = await aiGenerateMermaid({
        promptText: aiPrompt.trim(),
        diagramType,
        apiKey: state.settings.geminiApiKey,
        model: state.settings.geminiModel,
      });
      setCode(res.code);
      setDiagramTitle(aiPrompt.trim().slice(0, 42));
      toast(res.source === 'gemini' ? 'Generated with Gemini AI' : 'Generated smart UML template');
    } finally {
      setGenLoading(false);
    }
  };

  const downloadMermaidSVG = () => {
    if (!renderedSvg) return;
    const blob = new Blob([renderedSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${diagramTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadMermaidPNG = () => {
    if (!renderedSvg) return;
    const img = new Image();
    const blob = new Blob([renderedSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(800, img.width * 2);
      canvas.height = Math.max(500, img.height * 2);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = isDark ? '#150f0c' : '#fffcf7';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = `${diagramTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const handleGenerateImage = () => {
    if (!imgPrompt.trim()) return;
    if (imgMode === 'ai-web') {
      setImgLoading(true);
      const nextSeed = Math.floor(Math.random() * 10000);
      setImgSeed(nextSeed);
      const url = buildPollinationsImageUrl(imgPrompt.trim(), nextSeed);
      setGeneratedUrl(url);
    } else {
      const steps = imgPoints
        .split(/[,;\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const svg = buildOfflineInfographicSVG(imgPrompt.trim(), steps, isDark);
      setGeneratedUrl(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
    }
  };

  const downloadCurrentImage = () => {
    if (!generatedUrl) return;
    const a = document.createElement('a');
    a.href = generatedUrl;
    a.target = '_blank';
    a.download = `${imgPrompt.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30)}.${
      imgMode === 'infographic' ? 'svg' : 'png'
    }`;
    a.click();
  };

  const currentInfographicSvg = (() => {
    const steps = imgPoints
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return buildOfflineInfographicSVG(imgPrompt.trim() || 'Study Topic', steps, isDark);
  })();

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Header + Sub Tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
            Visual Studio
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            Mermaid UML & Flowchart live editor + AI visual diagram studio.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1">
          <button
            onClick={() => setSubTab('mermaid')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              subTab === 'mermaid'
                ? 'bg-[var(--accent-primary)] text-[#fffaf3]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <GitFork className="h-3.5 w-3.5" />
            Mermaid UML & Flowcharts
          </button>
          <button
            onClick={() => setSubTab('image')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              subTab === 'image'
                ? 'bg-[var(--accent-primary)] text-[#fffaf3]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            AI Image Diagram Studio
          </button>
        </div>
      </div>

      {savedToast && (
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--accent-emerald)] animate-pop-in">
          <Check className="h-3.5 w-3.5" /> {savedToast}
        </div>
      )}

      {/* SUB TAB 1: MERMAID UML & FLOWCHARTS */}
      {subTab === 'mermaid' && (
        <div className="space-y-4">
          {/* AI Prompt Bar */}
          <form onSubmit={handleAIGenerateMermaid} className="bento-card p-3 flex flex-col gap-2 md:flex-row">
            <select
              value={diagramType}
              onChange={(e) => setDiagramType(e.target.value)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] outline-none"
            >
              <option value="flowchart TD">Flowchart (Top-Down)</option>
              <option value="flowchart LR">Flowchart (Left-Right)</option>
              <option value="classDiagram">UML Class Diagram</option>
              <option value="sequenceDiagram">UML Sequence Diagram</option>
              <option value="stateDiagram-v2">UML State Chart</option>
              <option value="erDiagram">ER Diagram</option>
            </select>
            <input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Describe any UML or flowchart (e.g., Library management class diagram, TCP 3-way handshake)…"
              className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--accent-primary)]"
            />
            <button
              type="submit"
              disabled={genLoading}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg btn-primary px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {genLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Generate Diagram
            </button>
          </form>

          {/* One-click Sem IV Templates */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] mr-1">
              <LayoutTemplate className="h-3.5 w-3.5" /> Templates:
            </span>
            {MERMAID_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                onClick={() => {
                  setDiagramTitle(tpl.label);
                  setDiagramType(tpl.type);
                  setCode(tpl.code);
                }}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] transition cursor-pointer"
              >
                <span className="font-mono-num text-[10px] text-[var(--accent-primary)] mr-1">
                  {tpl.course}
                </span>
                {tpl.label}
              </button>
            ))}
          </div>

          {/* Split Editor + Live Preview */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Code Editor */}
            <div className="bento-card p-3 lg:col-span-5 flex flex-col">
              <div className="mb-2 flex items-center justify-between">
                <input
                  value={diagramTitle}
                  onChange={(e) => setDiagramTitle(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-[var(--text-primary)] outline-none flex-1 mr-2"
                />
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(code);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {copied ? <Check className="h-3 w-3 text-[var(--accent-emerald)]" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                rows={16}
                spellCheck={false}
                className="flex-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3 font-mono-num text-xs leading-relaxed text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
              />
              {mermaidErr && (
                <p className="mt-2 rounded-md bg-[var(--accent-rose)]/15 px-2.5 py-1.5 text-[11px] text-[var(--accent-rose)]">
                  {mermaidErr}
                </p>
              )}
            </div>

            {/* Live SVG Preview */}
            <div className="bento-card p-4 lg:col-span-7 flex flex-col">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-muted)]">Live Preview</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      onSaveDiagram({
                        id: `dg-${Date.now()}`,
                        title: diagramTitle,
                        type: 'mermaid',
                        codeOrUrl: code,
                        createdAt: Date.now(),
                      });
                      toast('Saved to Gallery!');
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" /> Save
                  </button>
                  <button
                    onClick={downloadMermaidSVG}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
                  >
                    <Download className="h-3 w-3" /> SVG
                  </button>
                  <button
                    onClick={downloadMermaidPNG}
                    className="inline-flex items-center gap-1 rounded-md btn-primary px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                  >
                    <Download className="h-3 w-3" /> PNG
                  </button>
                </div>
              </div>

              <div
                className="flex-1 min-h-[340px] overflow-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4 flex items-center justify-center"
                dangerouslySetInnerHTML={{ __html: renderedSvg }}
              />
            </div>
          </div>
        </div>
      )}

      {/* SUB TAB 2: AI IMAGE & DIAGRAM STUDIO */}
      {subTab === 'image' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="bento-card p-5 lg:col-span-5 space-y-4">
            <div>
              <span className="text-xs font-medium text-[var(--text-muted)]">Generator Engine</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  onClick={() => setImgMode('infographic')}
                  className={`rounded-lg border px-3 py-2 text-left text-xs transition cursor-pointer ${
                    imgMode === 'infographic'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)]'
                  }`}
                >
                  <div className="font-semibold">Vector Infographic</div>
                  <div className="text-[10px] text-[var(--text-muted)]">Instant · Works offline</div>
                </button>
                <button
                  onClick={() => setImgMode('ai-web')}
                  className={`rounded-lg border px-3 py-2 text-left text-xs transition cursor-pointer ${
                    imgMode === 'ai-web'
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)]'
                  }`}
                >
                  <div className="font-semibold">AI Image (Live)</div>
                  <div className="text-[10px] text-[var(--text-muted)]">Zero key · Unlimited</div>
                </button>
              </div>
            </div>

            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Diagram Title / Prompt
              <textarea
                value={imgPrompt}
                onChange={(e) => setImgPrompt(e.target.value)}
                rows={3}
                placeholder="e.g., Banker's Algorithm Deadlock Avoidance Steps"
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] p-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
              />
            </label>

            {imgMode === 'infographic' && (
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Key Stages (comma or newline separated, up to 4)
                <textarea
                  value={imgPoints}
                  onChange={(e) => setImgPoints(e.target.value)}
                  rows={3}
                  className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] p-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--accent-primary)]"
                />
              </label>
            )}

            <div className="flex flex-wrap gap-1.5">
              {THEORY_COURSES.slice(0, 4).map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setImgPrompt(`${c.code} ${c.shortTitle}: ${c.units[0].title}`);
                    setImgPoints(c.units[0].topics.slice(0, 4).map((t) => t.title).join(', '));
                  }}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  {c.code} preset
                </button>
              ))}
            </div>

            <button
              onClick={handleGenerateImage}
              className="flex w-full items-center justify-center gap-2 rounded-lg btn-primary py-2.5 text-xs font-semibold cursor-pointer"
            >
              {imgMode === 'ai-web' ? <RefreshCw className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
              {imgMode === 'ai-web' ? 'Generate AI Diagram Image' : 'Build Coffee Infographic'}
            </button>
          </div>

          {/* Preview Canvas */}
          <div className="bento-card p-5 lg:col-span-7 flex flex-col space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                {imgMode === 'ai-web' ? `AI Image Preview (Seed #${imgSeed})` : 'Coffee Vector Infographic Preview'}
              </span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => {
                    onSaveDiagram({
                      id: `dg-${Date.now()}`,
                      title: imgPrompt.slice(0, 42),
                      type: imgMode === 'ai-web' ? 'ai-image' : 'infographic',
                      codeOrUrl:
                        imgMode === 'ai-web'
                          ? generatedUrl || buildPollinationsImageUrl(imgPrompt, imgSeed)
                          : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(currentInfographicSvg)}`,
                      prompt: imgPrompt,
                      createdAt: Date.now(),
                    });
                    toast('Saved to Gallery!');
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" /> Save
                </button>
                <button
                  onClick={downloadCurrentImage}
                  className="inline-flex items-center gap-1 rounded-md btn-primary px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                >
                  <Download className="h-3 w-3" /> Download
                </button>
              </div>
            </div>

            <div className="relative flex-1 min-h-[300px] overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] flex items-center justify-center p-2">
              {imgMode === 'infographic' ? (
                <div
                  className="w-full max-w-full [&>svg]:w-full [&>svg]:h-auto"
                  dangerouslySetInnerHTML={{ __html: currentInfographicSvg }}
                />
              ) : generatedUrl && generatedUrl.startsWith('http') ? (
                <>
                  {imgLoading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[var(--bg-input)]/90 text-xs text-[var(--text-secondary)]">
                      <Loader2 className="h-6 w-6 animate-spin text-[var(--accent-primary)] mb-2" />
                      Brewing AI diagram image…
                    </div>
                  )}
                  <img
                    src={generatedUrl}
                    alt={imgPrompt}
                    onLoad={() => setImgLoading(false)}
                    onError={() => setImgLoading(false)}
                    className="max-h-[380px] w-full object-contain rounded-md"
                  />
                </>
              ) : (
                <div className="text-center p-6 text-xs text-[var(--text-muted)]">
                  <ImageIcon className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  Click <strong className="text-[var(--text-primary)]">Generate AI Diagram Image</strong> to create a custom visual diagram via Pollinations.ai (zero API key required).
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Saved Diagrams Gallery */}
      {state.savedDiagrams.length > 0 && (
        <div className="bento-card p-4 space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Saved Studio Gallery ({state.savedDiagrams.length})
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {state.savedDiagrams.map((dg) => (
              <div
                key={dg.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3"
              >
                <button
                  onClick={() => {
                    if (dg.type === 'mermaid') {
                      setSubTab('mermaid');
                      setDiagramTitle(dg.title);
                      setCode(dg.codeOrUrl);
                    } else {
                      setSubTab('image');
                      setImgPrompt(dg.prompt || dg.title);
                      setImgMode(dg.type === 'ai-image' ? 'ai-web' : 'infographic');
                      setGeneratedUrl(dg.codeOrUrl);
                    }
                  }}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {dg.title}
                  </div>
                  <div className="text-[10px] uppercase text-[var(--text-muted)]">{dg.type}</div>
                </button>
                <button
                  onClick={() => onDeleteDiagram(dg.id)}
                  className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--accent-rose)] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
