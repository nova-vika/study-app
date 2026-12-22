# Roast & Study — Semester IV Learning Hub

A coffee-themed, client-side study workspace built for **B.Tech Information Technology (Semester IV, PSNACET Autonomous — Regulations 2022)**.

**Live App:** https://roast-and-study.vercel.app  
**Repository:** https://github.com/nova-vika/study-app

---

## Features

1. **Dashboard** — Daily study progress, streak counter, 12-week activity heatmap, credit-weighted subject mastery chart, exam countdowns, quick tasks, and quick link to the 10.0 CGPA calculator.
2. **Syllabus Tracker** — Full Semester IV syllabus (6 theory courses + 3 practical labs + `NC2471` note excluded from CGPA). Cycle topic status (`To Do → Learning → Mastered`), save inline unit notes, check exam tips, prescribed textbooks, and reference links.
3. **AI Tutor** — 5 modes (`Simple Guide`, `13-Mark Answer`, `Practice Qs`, `Code / Trace`, `Quiz Me`), optional source-notes grounding, one-click **Save Card**, live Gemini API support (browser-local key), and built-in offline study guides.
4. **Mind Map Generator** — Interactive pan-and-zoom dot-grid canvas with draggable nodes, cubic Bezier connectors, inline editing, undo/redo, **Tree / Top-Down / Radial** auto-layouts, syllabus & AI topic generators, and **PNG / SVG / JSON** export.
5. **Flashcard Generator** — 54 preloaded flashcards with **SM-2 spaced repetition**, 3D flip animation, keyboard shortcuts (`Space`, `1–4`), custom cards, and an AI batch card generator.
6. **Exams & Deadlines** — Editable exam countdown dates (IA-1, IA-2, Model, End Exam, plus custom exams) and a full submission/deadline manager for assignments, lab records, projects, seminars, and viva prep.
7. **Visual Studio (UML / AI)**
   - **Mermaid UML & Flowcharts** — Live editor and preview, 8 Sem IV templates, AI diagram generation from text prompts, saved gallery, and SVG/PNG downloads.
   - **AI Image Diagram Studio** — Offline coffee-themed vector infographic builder plus zero-key AI diagram generation via Pollinations.ai.
8. **Practice Quiz** — 48 built-in MCQs with timer, explanations, weak-topic detection, attempt history, and AI custom MCQ generation.
9. **Pomodoro Timer & Lab Trackers** — Steaming coffee cup timer, completion chime, optional café brown-noise ambient audio (Web Audio API), automatic streak logging, and experiment/viva checklists for `IT2481`, `IT2482`, and `IT2483`.
10. **Notes** — Searchable Markdown notebook with pinning, Edit / Split / Preview modes, word count, and one-click summarize, flashcards, and mind map actions.
11. **To-Do List** — Daily task manager with priority tags, course labels, due dates, filters, and completion progress bar.
12. **Settings** — Switch between **Dark Espresso** and **Oat Latte** themes, customize daily goals, configure your optional Gemini API key, export/import full JSON backups, and reset data.

*(Press `Ctrl+K` / `Cmd+K` anywhere to search the entire syllabus and jump straight to any tool.)*

---

## Semester IV Curriculum Covered (22.5 CGPA Credits)

| Code | Course | Type | Credits |
| :--- | :--- | :--- | :---: |
| `IT2411` | Object Oriented Software Engineering | Theory (PCC) | 3 |
| `CS2C11` | Artificial Intelligence and Machine Learning | Theory (PCC) | 3 |
| `CS2C14` | Foundations of Data Science | Theory (PCC) | 3 |
| `IT2413` | Web Essentials | Theory (PCC) | 4 |
| `IT2C25` | Introduction to Operating Systems | Theory (PCC) | 3 |
| `GE2421` | Environmental Sciences and Sustainability | Theory (BSC) | 2 |
| `IT2481` | Operating Systems Laboratory | Practical (PCC) | 1.5 |
| `IT2482` | AI and Machine Learning Laboratory | Practical (PCC) | 1.5 |
| `IT2483` | Data Science Laboratory | Practical (PCC) | 1.5 |
| `NC2471` | NCC Credit Course Level 2 `#` | Optional (EEC) | 3 `#` |

> `#` `NC2471` grades appear on the mark sheet but are excluded from CGPA computation.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6
- **Styling:** Tailwind CSS v4 (custom **Dark Espresso** & **Oat Latte** CSS token themes, `Fraunces` + `Inter` + `JetBrains Mono`)
- **Charts & Diagrams:** Recharts, Mermaid.js, custom SVG/Canvas mind map & infographic engines
- **Icons:** Lucide React
- **Persistence:** Browser `localStorage` (with JSON export/import backups)
- **Hosting:** Vercel (auto-deploys from `main`)

---

## Local Development

```bash
git clone https://github.com/nova-vika/study-app.git
cd study-app
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

---

## Privacy & API Key Safety

- All notes, tasks, flashcards, mind maps, exam dates, and progress stay **locally in your browser** (`localStorage`).
- To move progress between devices, use **Settings → Export Backup (JSON)** and **Import Backup**.
- Optional Gemini API keys are entered inside **Settings** at runtime and stored only in your browser — **never committed to this repository**.

---

## Deployment

This project is connected to Vercel with Vite settings (`npm run build` → `dist`). Every push to `main` automatically triggers a production deployment at https://roast-and-study.vercel.app.
