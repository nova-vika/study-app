import { TutorMode } from '../types';
import { getCourseById } from './syllabus';

interface OfflineGuideResult {
  content: string;
}

const KEY_CHEATS: Record<string, Record<number, string>> = {
  it2411: {
    1: `**Unit I High-Yield Cheatsheet (OOSE):**
- **Process Models:** Waterfall (sequential, rigid), Incremental (deliver early), Spiral (risk-driven, Boehm), Unified Process (Inception → Elaboration → Construction → Transition).
- **Agile & XP:** Short iterations, customer collaboration, embracing change. **XP Values:** Communication, Simplicity, Feedback, Courage. Practices: Pair Programming, TDD, Continuous Integration, Refactoring.
- **ASD (Adaptive Software Development):** Speculate → Collaborate → Learn.
- **DSDM:** 80% solution in 20% time, MoSCoW prioritization (Must/Should/Could/Won't).
- **ARENA Case Study:** Online tournament management system (Organizers, Players, Spectators, Leagues, Matches).`,
    2: `**Unit II High-Yield Cheatsheet (OOSE):**
- **SRS (IEEE 830):** Functional + Non-Functional requirements, unambiguous, verifiable, traceable.
- **Formal Spec:** Finite State Machines (states, events, transitions) & Petri Nets (Places, Transitions, Arcs, Tokens).
- **UML Diagrams (Must draw cleanly!):**
  - *Structural:* Class, Component, Deployment.
  - *Behavioral:* Use Case, Sequence (Interaction), Activity, State Chart.`,
    3: `**Unit III High-Yield Cheatsheet (OOSE):**
- **Golden Rule:** **LOW Coupling** (less dependency) + **HIGH Cohesion** (single responsibility).
- **Design Patterns:**
  - *MVC:* Model (data), View (UI), Controller (logic).
  - *Observer / Pub-Sub:* One-to-many notification updates.
  - *Adapter:* Converts incompatible interface.
  - *Facade:* Simplified entry point to complex subsystem.
  - *Proxy:* Access control / lazy loading surrogate.
  - *Strategy:* Swappable algorithm family.
  - *Command:* Encapsulates request as an object (undo/queue).
- **Architectures:** Layered, Client-Server, N-Tier, Pipe & Filter.`,
    4: `**Unit IV High-Yield Cheatsheet (OOSE):**
- **Testing Pyramid:** Unit → Integration → System → Acceptance → Regression.
- **Black Box:** Equivalence Partitioning, Boundary Value Analysis (no source code seen).
- **White Box:** Basis Path Testing, Control Flow Graph, **Cyclomatic Complexity V(G) = E − N + 2 = P + 1**.
- **OO Testing:** Class-level, Inter-class, Thread-based, Use-case based testing; OOA/OOD walkthroughs.
- **Advanced:** Symbolic Execution, Model Checking, RFT (Rational Functional Tester), SCM.`,
    5: `**Unit V High-Yield Cheatsheet (OOSE):**
- **SCM:** Version control, Baselines, Change control, Auditing.
- **Scheduling:** WBS, Gantt charts, CPM/PERT critical path.
- **DevOps Pipeline:** Code Commit → Build → Automated Unit/Integration Tests → Artifact Repo → Staging Deploy → Prod Release → Monitoring.`,
  },
  cs2c11: {
    1: `**Unit I High-Yield Cheatsheet (AI & ML):**
- **Uninformed Search:** BFS (complete, optimal for unit cost, high memory), DFS (low memory, not optimal), UCS (expands lowest g(n)), IDS (best of BFS + DFS).
- **Heuristic Search:** **A*** uses \`f(n) = g(n) + h(n)\`. Admissible h(n) never overestimates true cost.
- **Local Search:** Hill Climbing (local maxima issue), Simulated Annealing (escapes using probability).
- **Adversarial:** Minimax + **Alpha-Beta Pruning** (prune when \`β ≤ α\`).`,
    2: `**Unit II High-Yield Cheatsheet (AI & ML):**
- **Propositional vs FOPL:** FOPL adds objects, predicates, functions & quantifiers (∀, ∃).
- **Chaining:** Forward (data-driven, bottom-up) vs Backward (goal-driven, top-down, Prolog).
- **Resolution Refutation:** Negate goal → convert KB to CNF → resolve complementary literals → derive empty clause \`□\`.
- **Knowledge Representation:** Ontologies, categories, event calculus, default reasoning.`,
    3: `**Unit III High-Yield Cheatsheet (AI & ML):**
- **Linear Regression:** \`ŷ = w₀ + w₁x\`, minimizes Sum of Squared Errors (OLS).
- **Logistic Regression:** Sigmoid \`σ(z) = 1 / (1 + e⁻ᶻ)\` for binary classification.
- **Naïve Bayes:** \`P(C|X) ∝ P(C) · Π P(xᵢ|C)\` (assumes conditional independence).
- **SVM:** Maximizes margin between classes using support vectors + Kernel Trick.
- **Decision Tree:** Splits by highest Information Gain / lowest Entropy or Gini. **Random Forest:** Bagged ensemble of trees.`,
    4: `**Unit IV High-Yield Cheatsheet (AI & ML):**
- **Ensemble Learning:**
  - *Bagging* (parallel, reduces variance, Random Forest)
  - *Boosting* (sequential, reduces bias, AdaBoost/XGBoost)
  - *Stacking* (meta-model combines diverse learners).
- **Clustering:** K-Means (minimize WCSS, choose k via Elbow), DBSCAN (\`eps\`, \`minPts\`, handles arbitrary shapes & noise).
- **GMM + EM:** Soft clustering using E-step (responsibilities) & M-step (update μ, Σ, π).`,
    5: `**Unit V High-Yield Cheatsheet (AI & ML):**
- **MDP Components:** States (S), Actions (A), Transition T(s,a,s'), Reward R(s), Discount γ.
- **Passive RL:** Fixed policy π; learns state utility U(s) (Direct Utility Estimation, ADP, TD Learning).
- **Active RL:** Learns optimal policy π* (e.g., Q-Learning), balances **Exploration vs Exploitation**.`,
  },
  cs2c14: {
    1: `**Unit I High-Yield Cheatsheet (Data Science):**
- **6-Step Process:** Goal → Retrieve → Prepare → Explore (EDA) → Model → Present & Automate.
- **Facets of Data:** Structured, Unstructured, NLP, Machine-generated, Graph, Audio/Video/Images, Streaming.
- **Data Warehouse vs Data Mining:** Warehouse stores cleaned historical data (OLAP); Mining extracts hidden patterns (classification, clustering, association).`,
    2: `**Unit II High-Yield Cheatsheet (Data Science):**
- **Central Tendency & Spread:** Mean, Median, Mode, Variance, SD, IQR.
- **z-Score:** \`z = (x − μ) / σ\`. Empirical rule: 68%–95%–99.7%.
- **Pearson Correlation (r):** Range \`[-1, +1]\`, measures linear strength & direction.
- **Residual Checks:** No autocorrelation, **Homoscedasticity** (equal spread) vs Heteroscedasticity (fan shape).`,
    3: `**Unit III High-Yield Cheatsheet (Data Science):**
- **Least Squares Line:** \`ŷ = a + bx\`, \`b = r · (sᵧ / sₓ)\`, \`a = ȳ − bx̄\`.
- **Standard Error of Estimate:** Typical prediction error around regression line.
- **r²:** Fraction of Y's variance explained by X.
- **Regression Towards the Mean:** Extreme values tend closer to average upon re-measurement.`,
    4: `**Unit IV High-Yield Cheatsheet (Data Science):**
- **SEM:** \`σ / √n\` (shrinks as sample size grows!).
- **z-Test Steps:** (1) State H₀ & H₁ → (2) Choose α → (3) Critical z (e.g. ±1.96 at 5%) → (4) Compute \`z = (x̄ − μ₀)/(σ/√n)\` → (5) Decision & plain-English interpretation.
- **Confidence Interval:** \`x̄ ± z_crit · (σ / √n)\`.`,
    5: `**Unit V High-Yield Cheatsheet (Data Science):**
- **NumPy:** \`np.array()\`, broadcasting, slicing, \`mean/std/reshape\`.
- **Pandas:** \`read_csv()\`, \`head/info/describe\`, \`fillna/dropna\`, \`groupby()\`.
- **Matplotlib:** \`plt.subplots()\`, histograms, errorbars, contour plots, annotations.
- **Seaborn:** \`sns.heatmap(df.corr(), annot=True)\`, \`pairplot\`, \`boxplot\`, \`histplot\`.`,
  },
  it2413: {
    1: `**Unit I High-Yield Cheatsheet (Web Essentials — 4 CREDITS!):**
- **HTTP Cycle:** DNS lookup → TCP handshake → HTTP Request (GET/POST) → Server processes → Response (200/404/500) → Browser renders DOM + CSSOM.
- **HTML5:** Semantic tags (\`<header>\`, \`<main>\`, \`<article>\`), input types (\`email\`, \`date\`, \`range\`), \`<audio>\`/\`<video>\`.
- **CSS3 Box Model:** Content → Padding → Border → Margin. Plus Flexbox/Grid, \`@keyframes\` animations, media queries.`,
    2: `**Unit II High-Yield Cheatsheet (Web Essentials):**
- **JS Core:** \`let\`/\`const\`, arrow functions, closures, objects & arrays (\`map\`, \`filter\`, \`reduce\`).
- **Validation:** \`const re = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;\` + \`re.test(email)\`.
- **Events & Errors:** \`addEventListener\`, \`event.preventDefault()\`, \`try / catch / finally\`.`,
    3: `**Unit III High-Yield Cheatsheet (Web Essentials):**
- **Angular CLI:** \`ng new\`, \`ng serve --open\`, \`ng g c header\`, \`ng g pipe custom\`.
- **Data Binding:** Interpolation \`{{x}}\`, Property \`[src]\`, Event \`(click)\`, Two-way \`[(ngModel)]\`.
- **Directives:** Structural (\`*ngIf\`, \`*ngFor\`) & Attribute (\`[ngClass]\`, \`[ngStyle]\`).
- **Custom Pipe:** \`@Pipe({name:'rev'})\` implementing \`PipeTransform\`.`,
    4: `**Unit IV High-Yield Cheatsheet (Web Essentials):**
- **Node.js Strengths:** V8 Engine + Single-threaded Event Loop + Non-blocking I/O.
- **Core Modules:** \`http\`, \`https\`, \`url\`, \`querystring\`, \`fs\`, \`events\`.
- **HTTP Server:** \`http.createServer((req, res) => { ... }).listen(3000)\`.`,
    5: `**Unit V High-Yield Cheatsheet (Web Essentials):**
- **SQL vs NoSQL:** Tables→Collections, Rows→Documents (BSON), Flexible schema, horizontal scaling.
- **CRUD:** \`insertOne()\`, \`find()\`, \`updateOne({$set:...})\`, \`deleteOne()\`.
- **Node + MongoDB:** Connect via official \`MongoClient\` using \`async/await\`.`,
  },
  it2c25: {
    1: `**Unit I High-Yield Cheatsheet (Operating Systems):**
- **OS Functions:** Process, Memory, File, I/O, Security & Resource management.
- **System Calls:** Process control, File, Device, Info, Communication (user mode ↔ kernel mode trap).
- **Booting:** Power-on → POST → **BIOS (MBR, 16-bit)** or **UEFI (GPT, Secure Boot, 64-bit)** → Bootloader → Kernel.`,
    2: `**Unit II High-Yield Cheatsheet (Operating Systems):**
- **CPU Scheduling:** FCFS, SJF/SRTF (optimal wait time), Priority, Round Robin (time quantum q).
- **Synchronization:** Critical Section (Mutual Exclusion, Progress, Bounded Waiting), Semaphores (\`wait/P\`, \`signal/V\`), Dining Philosophers.
- **Deadlock:** 4 Coffman conditions. **Banker’s Algorithm:** \`Need = Max − Allocation\`, find Safe Sequence.`,
    3: `**Unit III High-Yield Cheatsheet (Operating Systems):**
- **Memory:** Contiguous (First/Best/Worst Fit), **Paging** (fixed frames, no external frag), **Segmentation** (logical units).
- **Virtual Memory:** Demand paging + Page Fault handling.
- **Page Replacement:** FIFO (Belady's anomaly!), LRU, Optimal.
- **Thrashing:** Fixed by Working-Set Model or PFF control.`,
    4: `**Unit IV High-Yield Cheatsheet (Operating Systems):**
- **Disk Scheduling:** FCFS, SSTF, SCAN (elevator), C-SCAN (circular uniform), LOOK/C-LOOK.
- **File Allocation:** Contiguous (fast random, ext frag), Linked (no ext frag, slow random), Indexed (inode/index block, fast both).
- **Free Space:** Bit vector (bitmap), Linked list, Grouping, Counting.`,
    5: `**Unit V High-Yield Cheatsheet (Operating Systems):**
- **Hypervisors:** Type-1 (Bare metal: ESXi, Xen) vs Type-2 (Hosted: VirtualBox).
- **VMs vs Docker:** VMs bundle full Guest OS; Docker containers share host OS kernel (tiny, instant boot).
- **Mobile OS:** Android (Linux kernel + ART + Framework) vs iOS (XNU/Darwin + Cocoa Touch).`,
  },
  ge2421: {
    1: `**Unit I High-Yield Cheatsheet (EVS & Sustainability):**
- **Ecosystem & Energy Flow:** Producers → Consumers → Decomposers (**10% Law**).
- **India Biodiversity Hotspots:** Himalayas, Western Ghats, Indo-Burma, Sundaland.
- **Conservation:** *In-situ* (National Parks, Sanctuaries, Biosphere Reserves) vs *Ex-situ* (Seed banks, Zoos, Botanical Gardens).`,
    2: `**Unit II High-Yield Cheatsheet (EVS & Sustainability):**
- **Pollution Framework:** Always write **Definition → Causes → Effects → Control Measures**.
- **E-Waste:** Reduce/Reuse/Refurbish, EPR, certified dismantling & metal recovery.
- **EIA:** Screening → Scoping → Baseline → Impact Prediction → Mitigation → Monitoring.`,
    3: `**Unit III High-Yield Cheatsheet (EVS & Sustainability):**
- **New Renewables:** Hydrogen fuel cells (zero tailpipe CO₂, only H₂O), Ocean/OTEC (ΔT ≥ 20°C), Tidal barrages/turbines, Geothermal (24/7 baseload heat).`,
    4: `**Unit IV High-Yield Cheatsheet (EVS & Sustainability):**
- **3 Pillars:** Economic + Social + Environmental.
- **Carbon Footprint vs Credit:** Total GHG emitted (CO₂e) vs tradable right to emit **1 metric tonne CO₂e**.
- **Climate Action:** MDGs → SDGs, Paris Agreement, mitigation & adaptation.`,
    5: `**Unit V High-Yield Cheatsheet (EVS & Sustainability):**
- **Zero Waste & 3R:** Reduce, Reuse, Recycle. **Circular Economy** eliminates disposal.
- **ISO 14000 / 14001:** Environmental Management System (EMS) standard.
- **Green Habitat:** Passive cooling, solar roofs, rainwater harvesting, EV transit, carbon sequestration.`,
  },
};

export function generateOfflineTutorReply(params: {
  question: string;
  courseId: string;
  unitNumber: number;
  mode: TutorMode;
  sourceNotes?: string;
}): OfflineGuideResult {
  const { question, courseId, unitNumber, mode, sourceNotes } = params;
  const course = getCourseById(courseId);
  const unit = course?.units.find((u) => u.unitNumber === unitNumber);
  const unitCheat = KEY_CHEATS[courseId]?.[unitNumber] || '';
  const subjectLabel = course ? `${course.code} ${course.shortTitle}` : 'Semester IV';
  const unitLabel = unit ? `Unit ${unit.unitNumber}: ${unit.title}` : `Unit ${unitNumber}`;
  const cleanQ = question.trim() || unit?.title || subjectLabel;

  const sourceNoteBlock =
    sourceNotes && sourceNotes.trim().length > 0
      ? `\n\n---\n### From Your Pasted Source Notes\n> I scanned **${sourceNotes.trim().split(/\s+/).length} words** from your notes. Key lines matching *"${cleanQ}"*:\n` +
        sourceNotes
          .split(/\n+/)
          .filter((l) => l.trim().length > 0)
          .slice(0, 3)
          .map((l) => `- ${l.trim().slice(0, 140)}${l.trim().length > 140 ? '…' : ''}`)
          .join('\n')
      : '';

  if (mode === 'exam13') {
    return {
      content: `## 13-Mark Exam Answer Blueprint — ${subjectLabel}
**Topic:** ${cleanQ} (${unitLabel})

### 1. Definition / Introduction (2 Marks)
Start with a crisp, textbook-accurate 2–3 line definition of **${cleanQ}**, highlighting *why* it matters in ${course?.shortTitle || 'this subject'}.

### 2. Core Architecture / Neat Diagram (3 Marks)
Always draw a clean labeled block/flow diagram with boxes and arrows. Examiners award instant visual credit for structured diagrams.

### 3. Working / Step-by-Step Explanation (5 Marks)
Break the explanation into **5–6 numbered points** with underlined keywords:
${unit?.topics.slice(0, 5).map((t, i) => `${i + 1}. **${t.title}** — define, explain mechanism, and link back to the main goal.`).join('\n') || '1. Core principle\n2. Input/Process/Output\n3. Key trade-off\n4. Real-world example'}

### 4. Advantages, Limitations & Example (3 Marks)
- **Pros:** Scalability, clarity, or efficiency gain.
- **Cons:** Overhead, assumptions, or edge-case cost.
- **Example / Case Study:** ${courseId === 'it2411' ? 'Apply to the **ARENA** tournament system!' : 'Give one concrete real-world IT application.'}

---
${unitCheat}${sourceNoteBlock}

*Tip: Add a free Gemini API key in **Settings** for custom word-for-word 13-mark answers written live for any question!*`,
    };
  }

  if (mode === 'questions') {
    const tList = unit?.topics || [];
    return {
      content: `## High-Yield Practice Questions — ${subjectLabel}
**${unitLabel}**

### Part A — Short 2-Mark Questions
1. Define **${tList[0]?.title || cleanQ}**.
2. Differentiate between two key methods in **${tList[1]?.title || unit?.title || cleanQ}**.
3. State two real-world applications or advantages of **${tList[2]?.title || cleanQ}**.
4. List the key limitation/challenge associated with **${cleanQ}**.

### Part B — Big 13-Mark / 15-Mark Questions
1. Explain **${tList[0]?.title || cleanQ}** and **${tList[1]?.title || 'its workflow'}** in detail with a neat labeled diagram and example.
2. Compare the major approaches/algorithms covered in **${unit?.title || cleanQ}** in a structured table (concept, complexity/cost, pros, cons).
3. ${unit?.examTips || `Solve a step-by-step case study or numerical problem based on ${cleanQ}.`}

---
${unitCheat}${sourceNoteBlock}`,
    };
  }

  if (mode === 'code') {
    return {
      content: `## Code / Algorithm Walkthrough — ${subjectLabel}
**Focus:** ${cleanQ} (${unitLabel})

${unitCheat}

### Exam Coding / Trace Checklist
1. **Inputs & Outputs:** Write clear variable definitions before coding.
2. **Step-by-step Pseudocode:** Examiners reward clean logic even if minor syntax differs.
3. **Dry Run Example:** Trace a tiny 3–4 element input showing intermediate states/tables.
4. **Time & Space Complexity:** Add one closing line (e.g., \`O(n log n)\` time, \`O(n)\` space).${sourceNoteBlock}

*Connect a Gemini API key in **Settings** to generate runnable Python / C / JS / Angular / Node / MongoDB code tailored to "${cleanQ}".*`,
    };
  }

  if (mode === 'socratic') {
    return {
      content: `## Socratic Check-In — ${subjectLabel}
Let's test if you *truly* understand **${cleanQ}** (${unitLabel})! Answer these 3 quick prompts in your own words:

1. **Explain it simply:** In *one sentence*, what problem does **${cleanQ}** solve?
2. **Compare it:** How would things break or worsen if we didn't use it?
3. **Apply it:** ${courseId === 'it2411' ? 'How does this show up inside the ARENA case study?' : 'Give one real-world app/scenario where you would pick this approach first.'}

Reply with your answers below! *(With a Gemini API key in Settings, I'll grade your answer, point out gaps, and give you a score out of 10.)*

---
${unitCheat}${sourceNoteBlock}`,
    };
  }

  // Default: ELI5 / Simple explanation
  return {
    content: `## Simple Study Guide — ${subjectLabel}
**${unitLabel}** • Asking about: **${cleanQ}**

### Quick Mental Model
Think of **${cleanQ}** like organizing a busy college fest desk: you define clear rules, avoid wasted effort, and measure results so everything stays smooth under pressure. In exams, **clarity + one clean diagram + one concrete example** always beats memorizing giant paragraphs.

### Must-Know Cheatsheet for ${unitLabel}
${unitCheat}

### Key Exam Hint
> ${unit?.examTips || 'Focus on neat headings, comparison tables, and labeled diagrams.'}${sourceNoteBlock}

---
*Running in **Smart Offline Mode**. Want live, personalized AI answers, custom derivations, and graded practice? Paste your free Gemini API key in **Settings** anytime!*`,
  };
}
