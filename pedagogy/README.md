## Pedagogy
<p align="center">
<br>
<b>Experiment: Inter-process Communication (IPC) Mechanisms <a name="top"></a></b>
</p>

<b>Discipline</b> | Computer Science & Engineering / Electrical Engineering
:--|:--|
<b>Lab</b> | Operating Systems Lab
<b>Experiment</b> | Inter-process Communication (IPC) Mechanisms
<b>Developer</b> | Manvi Jain, Department of Electrical Engineering, Dayalbagh Educational Institute (DEI)

<h4><a href="#LO">1. Focus Area &amp; Prerequisites</a></h4>
<h4><a href="#OBJ">2. Learning Objectives &amp; Outcomes</a></h4>
<h4><a href="#IS">3. Instructional Strategy &amp; Experiment Workflow</a></h4>
<h4><a href="#SIM">4. Simulation Design</a></h4>
<h4><a href="#AQ">5. Assessment Strategy (Task &amp; Assessment Questions)</a></h4>
<h4><a href="#SI">6. Simulator Interactions &amp; Expected Results</a></h4>
<hr>

<a name="LO"></a>
#### 1. Focus Area & Prerequisites

- **Focus Area:** Reinforce theoretical concepts of Inter-process Communication (IPC), synchronization, blocking semantics, and race conditions through interactive browser-based simulation.
- **Prerequisites:**
  - Basic understanding of programs vs. processes and isolated address spaces.
  - Familiarity with process states (`Ready`, `Running`, `Blocked`, `Completed`).
  - Introductory knowledge of queues (FIFO) and bounded buffers.
  - High-level awareness of concurrent execution on modern operating systems.

![Experiment Pedagogical Workflow](images/ipc-workflow.svg)

<br/>
<div align="right"><b><a href="#top">↥ back to top</a></b></div>
<hr>

<a name="OBJ"></a>
#### 2. Learning Objectives, Cognitive Level & Learning Outcomes

| Sr. No | Learning Objective | Cognitive Level | Action Verb |
| :--- | :--- | :--- | :--- |
| 1. | Differentiate between Shared Memory, Message Passing (Message Queue), and Pipe-based IPC models. | Understand | Differentiate |
| 2. | Construct simulated multi-process communication scenarios with configurable buffer capacities. | Apply | Construct |
| 3. | Analyze the impact of Blocking vs. Non-blocking operations under full and empty buffer conditions. | Analyze | Analyze |
| 4. | Demonstrate how unsynchronized concurrent updates cause race conditions and how mutual exclusion resolves them. | Apply / Analyze | Demonstrate |
| 5. | Evaluate trade-offs among IPC mechanisms for real-world operating system applications. | Evaluate | Evaluate |

**Learning Outcomes:** After completing this experiment, students will be able to:
1. Explain how processes exchange data despite address-space isolation.
2. Predict process state transitions when buffers fill or empty in blocking vs. non-blocking modes.
3. Diagnose lost-update race conditions and justify mutual exclusion in shared memory.
4. Select the appropriate IPC mechanism for a given performance, safety, and directionality requirement.

<br/>
<div align="right"><b><a href="#top">↥ back to top</a></b></div>
<hr>

<a name="IS"></a>
#### 3. Instructional Strategy & Experiment Workflow

###### Name of Instructional Strategy: Guided Discovery & Interactive Simulation (Constructivist Model)
###### Assessment Method: Diagnostic Pretest + Hands-on Simulation Tasks + Summative Posttest + Conceptual Assignment

**Experiment Workflow:**
1. **Activate Prior Knowledge (Pretest):** Students complete a 5-question MCQ pretest covering processes, memory isolation, FIFO queues, and process states.
2. **Concept Building (Theory):** Students review concise explanations and SVG diagrams covering Shared Memory, Message Passing, Pipes, blocking modes, synchronization, and race conditions.
3. **Guided Exploration (Procedure & Simulation):** Students create processes, configure capacities, toggle synchronization/blocking modes, execute operations, and examine the real-time communication trace.
4. **Reflection & Comparison:** Students compare synchronized vs. unsynchronized shared memory results and review the IPC comparison matrix.
5. **Evaluation (Posttest & Assignment):** Students complete a 5-question MCQ posttest and 5 conceptual/practical assignment prompts.

<br/>
<div align="right"><b><a href="#top">↥ back to top</a></b></div>
<hr>

<a name="SIM"></a>
#### 4. Simulation Design

The simulator runs entirely client-side using **HTML5, CSS3, and Vanilla ES6 JavaScript**:
- **Process Manager:** Dynamically creates/removes up to 8 processes (`P1`–`P8`) with live state tracking (`Ready`, `Running`, `Blocked`, `Completed`).
- **Mechanism Selector:** Switches dynamically among Shared Memory, Message Passing (Message Queue), and Pipes with context-aware controls and diagrams.
- **Buffer Engine:** Validates capacities (`1`–`8`), tracks occupancy and available space, and flags empty/full states visually.
- **Blocking/Non-blocking Controller:** Maintains a wait queue for blocked senders/receivers and automatically wakes/resumes them when conditions clear; returns immediate `EAGAIN` status in non-blocking mode.
- **Synchronization & Race Lab:** Provides a Mutex toggle and deterministic 4-step interleaved concurrent update demo showing side-by-side unsynchronized vs. synchronized final values.
- **Communication Trace Console:** Logs sequentially numbered, tag-colored events (`INFO`, `OP`, `SYNC`, `BLOCK`, `RESUME`, `WARN`, `RACE`, `ERROR`).

<br/>
<div align="right"><b><a href="#top">↥ back to top</a></b></div>
<hr>

<a name="AQ"></a>
#### 5. Assessment Strategy (Task & Assessment Questions)

| Sr. No | Learning Objective | Task to be Performed in Simulator | Assessment Question (Pretest / Posttest / Assignment) |
| :--- | :--- | :--- | :--- |
| 1. | LO1 | Switch across Shared Memory, Message Passing, and Pipes and initialize each with capacity `4`. | Which IPC mechanism offers the fastest data transfer after setup by avoiding per-operation kernel copies? |
| 2. | LO2 | Create `P1` and `P2`, fill the Message Queue to capacity, then dequeue all messages. | What is the occupancy and buffer status when `k = N` and when `k = 0`? |
| 3. | LO3 | Send to a full queue and read from an empty pipe in Blocking vs. Non-blocking modes. | Compare process state behavior on a full buffer in Blocking vs. Non-blocking mode. |
| 4. | LO4 | Run Concurrent Update (`initial=10`, `Δ1=+5`, `Δ2=+3`) with Mutex OFF, then ON. | Why did the unsynchronized run produce `13` instead of `18`? |
| 5. | LO5 | Review the Comparison Panel and test buffer capacities `1`, `3`, and `6`. | Propose a suitable IPC mechanism and pipe topology for two unrelated processes needing full-duplex transfer. |

<br/>
<div align="right"><b><a href="#top">↥ back to top</a></b></div>
<hr>

<a name="SI"></a>
#### 6. Simulator Interactions & Expected Results

| Sr. No | What Students Will Do | What Simulator Will Do | Purpose / Expected Result |
| :--- | :--- | :--- | :--- |
| 1. | Click **Create Process** twice | Creates `P1` and `P2` in `Ready` state; logs creation events. | Understand dynamic process creation and unique PID assignment. |
| 2. | Enter invalid capacity (e.g., `0` or `12`) | Rejects input with inline validation message. | Reinforce bounded buffer constraints. |
| 3. | Run Shared Memory **Load Concurrent Update** (Mutex OFF) | Interleaves `P1` and `P2` reads, flashes conflict animation, outputs lost update (`13`). | Observe race condition directly. |
| 4. | Toggle **Mutex ON** and re-run | Locks critical section for `P1`, blocks `P2` briefly, wakes `P2`, outputs correct value (`18`). | Verify mutual exclusion prevents conflicting updates. |
| 5. | Fill Message Queue/Pipe and trigger another Send/Write | Blocks sender (Blocking mode) or logs immediate `EAGAIN` (Non-blocking mode). | Contrast blocking vs. non-blocking semantics. |
| 6. | Trigger Receive/Read after sender is blocked | Dequeues oldest item (FIFO), automatically wakes blocked sender, inserts pending item. | Demonstrate automatic producer-consumer wakeup. |
