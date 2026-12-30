## Introduction


<b>Discipline | <b>Computer Science & Engineering / Electrical Engineering
:--|:--|
<b> Lab | <b> Operating Systems Lab
<b> Experiment|     <b> Experiment 1: Inter-process Communication (IPC) Mechanisms

### About the Experiment 

This Virtual Lab demonstrates and compares three fundamental Inter-process Communication (IPC) mechanisms — **Shared Memory**, **Message Passing (Message Queue)**, and **Pipes** — using simulated processes running entirely in the browser. Learners can create processes, inspect lifecycle states (`Ready`, `Running`, `Blocked`, `Completed`), configure buffer capacities, switch between **Blocking** and **Non-blocking** communication modes, observe **race conditions**, and compare **unsynchronized vs. synchronized** shared memory updates in real time.

<b>Name of Developer | <b> Manvi Jain
:--|:--|
<b> Institute | <b> Dayalbagh Educational Institute (DEI)
<b> Email id|     <b> manvijain@dei.ac.in (replace with official email if required)
<b> Department |  <b> Electrical Engineering

### Contributors List

SrNo | Name | Faculty or Student | Department| Institute | Email id
:--|:--|:--|:--|:--|:--|
1 | Manvi Jain | Developer | Electrical Engineering | Dayalbagh Educational Institute (DEI) | —

---

### Technology Stack

- **HTML5** (semantic markup and accessible controls)
- **CSS3** (responsive academic layout, Flexbox/Grid, CSS animations)
- **Vanilla JavaScript (ES6)** (zero external frameworks, zero backend, zero database)

No React, Angular, Vue, TypeScript, PHP, Bootstrap, Node.js backend, or external APIs are used.

---

### Repository Structure

Preserves the official Virtual Labs `ph3-exp-template` directory structure:

```text
ipc-virtual-lab/
├── index.html                        # Full Virtual Labs portal (Aim, Theory, Pretest, Procedure, Simulation, Posttest, Assignment, References)
├── assets/
│   ├── css/vlabs.css                 # Official Virtual Labs Phase-3 inspired academic theme
│   └── js/portal.js                  # Navigation, responsive sidebar, quiz engine, section routing
├── experiment/
│   ├── experiment-name.md            # Experiment title
│   ├── aim.md                        # Experiment aim
│   ├── theory.md                     # Detailed undergraduate-level theory with diagrams
│   ├── pretest.json                  # 5-question Pretest (Virtual Labs JSON v2.0 schema)
│   ├── procedure.md                  # 10-step simulation procedure
│   ├── posttest.json                 # 5-question Posttest (Virtual Labs JSON v2.0 schema)
│   ├── assignment.md                 # 5 conceptual and practical assignment questions
│   ├── references.md                 # Standard OS textbooks & POSIX/Linux documentation
│   ├── contributors.md               # Developer & SME details
│   ├── images/                       # Theory & IPC architecture SVG diagrams
│   └── simulation/
│       ├── index.html                # Standalone interactive IPC simulator
│       ├── css/main.css              # Simulator styles & communication animations
│       ├── js/main.js                # Complete IPC simulation engine (ES6)
│       └── images/                   # Simulation visual assets directory
├── pedagogy/
│   ├── README.md                     # Complete pedagogical framework & assessment strategy
│   └── images/                       # Pedagogy visual workflow diagram
└── storyboard/
    ├── README.md                     # Complete storyboard document
    ├── flowchart/                    # Simulation logic flowchart (SVG + README)
    ├── mindmap/                      # Experiment concept mindmap (SVG + README)
    └── storyboard/                   # Scene-by-scene storyboard frames (SVG + README)
```

---

### Local Execution Instructions

No build step or backend server is required.

**Option 1 — Open directly in a browser (recommended for quick viewing):**
1. Download or clone the repository.
2. Double-click `index.html` at the repository root to open the complete Virtual Lab portal with all 8 sections.
3. Alternatively, open `experiment/simulation/index.html` directly to launch only the interactive IPC simulator.

**Option 2 — Run using a lightweight local HTTP server:**
```bash
# Using Python 3 (built-in)
cd ipc-virtual-lab
python -m http.server 8000
# Open http://localhost:8000/ in your browser
```
Or using the VS Code **Live Server** extension (`Right-click index.html → Open with Live Server`).

---

### Deployment Instructions

#### A. GitHub Pages (Direct Static Hosting)
1. Push the repository to GitHub (e.g., `main` branch).
2. Navigate to **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Choose branch `main` and folder `/ (root)`, then click **Save**.
5. Access the live lab at `https://<username>.github.io/<repo-name>/`.

#### B. Official Virtual Labs Phase-3 Build Pipeline
1. Work on the `dev` branch and merge tested changes into the `testing` branch.
2. The `.github/workflows/deployment-script.yml` workflow clones `virtual-labs/ph3-lab-mgmt`, runs `npm run build-exp`, validates the experiment descriptor/quizzes, and deploys the compiled output to `gh-pages`.
3. `experiment/simulation/index.html` is fully self-contained and compatible with the Virtual Labs Phase-3 simulation iframe loader.
