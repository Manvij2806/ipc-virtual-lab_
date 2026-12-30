## Storyboard

**Experiment 1: Inter-process Communication (IPC) Mechanisms**  
**Developer:** Manvi Jain | Department of Electrical Engineering | Dayalbagh Educational Institute (DEI)

### 1. Story Outline

In an undergraduate Operating Systems course, students often struggle to visualize how isolated processes exchange data safely without stepping on each other's memory. Textbooks show static arrows, which makes race conditions, blocking queues, and FIFO pipe behavior feel abstract.

This Virtual Lab transforms those concepts into an interactive, browser-based laboratory. Students step into the role of an OS scheduler and systems engineer: they create simulated processes, pick one of three classic IPC mechanisms (**Shared Memory**, **Message Passing**, or **Pipes**), configure bounded buffer capacity, and trigger live reads, writes, sends, receives, and concurrent updates.

By watching processes move between `Ready`, `Running`, `Blocked`, and `Completed`, witnessing a real lost-update race condition firsthand, and immediately fixing it with a mutex lock, students build deep intuition for how modern operating systems manage inter-process communication.

---

### 2. Story

#### 2.1 Set the Visual Stage Description
When a learner opens the IPC Virtual Lab simulator, they see a clean academic dashboard styled in the official Virtual Labs Phase-3 palette (blue headers, orange accent highlights, crisp neutral cards). A status banner at the top guides the learner step-by-step. On the left sit the **Configuration Panel** (mechanism dropdown, blocking/non-blocking or mutex synchronization toggle, buffer capacity input, Initialize button, process creation input, Quick Demo Setup, Reset) and the **Process Panel** listing each created process with its PID, current operation, state badge, and safe remove button.

On the right, the **Visualization Panel** displays live buffer metrics (capacity, occupancy, available space, percentage bar) and an animated diagram tailored to the selected mechanism (`Process A ↔ Shared Memory ↔ Process B`, `Sender → Kernel Message Queue → Receiver`, or `Writer → FIFO Pipe Buffer → Reader`). Directly underneath sit the **Operations & Execution Controls** (mechanism-specific actions, Step Forward, Execute, Clear Trace) and a dark terminal-style **Output Console & Communication Trace**. Spanning the bottom is the **Comparison Panel** contrasting all three mechanisms with the active column highlighted.

#### 2.2 Set User Objectives & Goals
The learner aims to:
1. Initialize and operate all three IPC mechanisms successfully.
2. Observe how buffer occupancy updates during insertions and removals.
3. Compare blocking vs. non-blocking behavior when buffers are full or empty.
4. Reproduce an unsynchronized race condition in Shared Memory and prevent it using Mutex synchronization.
5. Record findings to answer the Posttest and Assignment accurately.

#### 2.3 Set the Pathway Activities
1. Start at **Aim** and **Theory** to review diagrams of Shared Memory, Message Passing, Pipes, and process states.
2. Attempt the **Pretest** (5 MCQs) to verify prerequisite knowledge.
3. Read the 10-step **Procedure**.
4. Enter **Simulation**:
   - Run **Shared Memory** with `Mutex OFF` → Load Concurrent Update → step through to see lost update.
   - Toggle `Mutex ON` → re-run with identical values → compare side-by-side box.
   - Switch to **Message Passing** → test full queue and empty queue in both Blocking and Non-blocking modes.
   - Switch to **Pipes** → write multiple tokens, verify strict FIFO order on read, and test wakeup of blocked writer/reader.
5. Review the **Comparison Panel** and **Output Console** trace.
6. Attempt the **Posttest** (5 MCQs) and reflect on the **Assignment** questions.

#### 2.4 Set Challenges and Questions / Complexity / Variations
- Varying buffer capacity from `1` to `8` changes how quickly a channel hits full occupancy.
- Choosing custom deltas (`Δ1`, `Δ2`) and initial values in Shared Memory lets learners verify that the race condition happens for *any* conflicting update, not just hardcoded numbers.
- Attempting to remove a process holding a mutex lock tests safe resource-management rules.

#### 2.5 Allow Pitfalls
- Trying to operate before clicking **Initialize** triggers a clear warning and keeps action buttons disabled.
- Entering out-of-range buffer capacities (`0`, `-2`, `20`, or text) triggers inline validation errors.
- Running Shared Memory concurrent updates with Mutex **OFF** deliberately yields the wrong answer (lost update) so attentive learners notice the discrepancy against the Expected Value card.
- Selecting the same process as both Active Process and Peer in the race demo warns the learner that two distinct processes are required.

#### 2.6 Conclusion
At the end of the experiment, learners review their **Pretest** and **Posttest** percentage scores with per-question explanations, confirm that their **Shared Memory Comparison Card** shows both unsynchronized and synchronized outcomes, and use the numbered **Communication Trace** to justify their **Assignment** answers.

#### 2.7 Equations / Formulas
- Available buffer space: `available = capacity - occupancy` (where `0 <= occupancy <= capacity`)
- Expected concurrent Shared Memory sum: `expected = initial + delta1 + delta2`
- Quiz score percentage: `score% = round((correct / total) * 100)`

---

### 3. Flowchart

![IPC Simulator Flowchart](flowchart/ipc-flowchart.svg)

See [flowchart/README.md](flowchart/README.md).

### 4. Mindmap

![IPC Experiment Mindmap](mindmap/ipc-mindmap.svg)

See [mindmap/README.md](mindmap/README.md).

### 5. Storyboard

![IPC Storyboard Scenes](storyboard/ipc-storyboard.svg)

See [storyboard/README.md](storyboard/README.md).
