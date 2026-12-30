/* =====================================================================
   IPC Mechanisms Virtual Lab — Interactive Simulation Engine (ES6)
   Pure Vanilla JavaScript • Zero Frameworks • Zero Backend
   Developer: Manvi Jain | DEI | Dept. of Electrical Engineering
   ===================================================================== */

(function () {
  "use strict";

  const MAX_PROCESSES = 8;
  const MIN_CAPACITY = 1;
  const MAX_CAPACITY = 32;

  const MECH_LABELS = {
    shared_memory: "Shared Memory",
    message_passing: "Message Passing",
    pipes: "Pipes",
  };

  /* -------------------- Central Simulation State -------------------- */
  const state = {
    mechanism: "shared_memory",
    commMode: "blocking", // "blocking" | "non_blocking"
    syncEnabled: true,
    initialized: false,
    capacity: 4,
    nextPid: 1,
    traceSeq: 0,
    msgAutoSeq: 1,
    pipeAutoSeq: 1,
    processes: [], // { id, label, state, operation, blockedOp }
    // Shared Memory state
    shm: {
      slots: [], // string | null
      lockOwner: null, // process id or null
      waitQueue: [], // process ids waiting to enter CS
      lastAccess: "No process accessing shared memory",
      activePair: ["P1", "P2"],
      lastFlash: { index: -1, type: "" },
    },
    // Message Passing state
    mq: {
      items: [], // { id, from, to, text }
      blockedOps: [], // { type: "send"|"receive", pid, peer, payload }
    },
    // Pipes state
    pipe: {
      items: [], // { id, from, to, text }
      blockedOps: [], // { type: "write"|"read", pid, peer, payload }
    },
    // Pending step-by-step execution queue (used for Race Condition demo & auto-steps)
    stepQueue: [],
    isAutoRunning: false,
    // Side-by-side comparison tracker for Shared Memory race condition
    raceStats: {
      initial: null,
      delta1: null,
      delta2: null,
      expected: null,
      unsyncValue: null,
      syncValue: null,
    },
  };

  /* -------------------- DOM Cache -------------------- */
  const el = {};

  function cacheElements() {
    const ids = [
      "simBanner", "bannerText", "activeMechBadge",
      "ipcMechanism", "commModeGroup", "commMode", "commModeHelp",
      "syncGroup", "syncToggle", "syncHelp",
      "bufferCapacity", "btnInit", "capacityError",
      "processLabel", "btnCreateProcess", "btnQuickSetup", "btnReset",
      "processCount", "processList",
      "initStatusPill", "bufferStatePill",
      "metricCapacity", "metricOccupancy", "metricAvailable", "metricMode",
      "occupancyFill", "occupancyText",
      "viewSharedMemory", "viewMessagePassing", "viewPipes",
      "shmLockBadge", "shmAccessInfo", "shmNodeA", "shmNodeAId", "shmNodeAState",
      "shmNodeB", "shmNodeBId", "shmNodeBState", "shmPacketA", "shmPacketB",
      "shmSlots", "shmWaitList",
      "raceCompareCard", "raceSummaryTag", "unsyncResult", "unsyncDetail",
      "expectedResult", "expectedDetail", "syncResult", "syncDetail",
      "mqSenderNode", "mqSenderId", "mqSenderState",
      "mqReceiverNode", "mqReceiverId", "mqReceiverState",
      "mqPacketIn", "mqPacketOut", "mqSlots", "mqWaitList",
      "pipeWriterNode", "pipeWriterId", "pipeWriterState",
      "pipeReaderNode", "pipeReaderId", "pipeReaderState",
      "pipePacketIn", "pipePacketOut", "pipeSlots", "pipeWaitList",
      "stepQueueBadge",
      "ctrlSharedMemory", "ctrlMessagePassing", "ctrlPipes",
      "shmProcessSelect", "shmSlotSelect", "shmValueInput",
      "btnShmRead", "btnShmWrite", "shmPeerSelect", "shmDelta1", "shmDelta2", "btnLoadRaceDemo",
      "mqSenderSelect", "mqReceiverSelect", "mqMessageInput", "btnMqSend", "btnMqReceive",
      "pipeWriterSelect", "pipeReaderSelect", "pipeDataInput", "btnPipeWrite", "btnPipeRead",
      "btnStepForward", "btnExecute", "btnClearTrace",
      "traceConsole", "traceCount",
    ];
    ids.forEach((id) => {
      el[id] = document.getElementById(id);
    });
  }

  /* -------------------- Helper Utilities -------------------- */
  function findProcess(pid) {
    return state.processes.find((p) => p.id === pid) || null;
  }

  function setProcessState(pid, procState, operationText) {
    const proc = findProcess(pid);
    if (!proc) return;
    proc.state = procState;
    if (operationText !== undefined) {
      proc.operation = operationText;
    }
  }

  function setBanner(message, tone = "info") {
    el.bannerText.textContent = message;
    el.simBanner.classList.remove("is-warn", "is-error", "is-ok");
    if (tone === "warn") el.simBanner.classList.add("is-warn");
    else if (tone === "error") el.simBanner.classList.add("is-error");
    else if (tone === "ok") el.simBanner.classList.add("is-ok");
  }

  function logTrace(message, tag = "INFO") {
    state.traceSeq += 1;
    const tagClass = `trace-${tag.toLowerCase()}`;
    const entry = document.createElement("div");
    entry.className = `trace-entry ${tagClass}`;

    const num = document.createElement("span");
    num.className = "trace-num";
    num.textContent = `[${state.traceSeq}]`;

    const badge = document.createElement("span");
    badge.className = "trace-tag";
    badge.textContent = tag;

    const msg = document.createElement("span");
    msg.className = "trace-msg";
    msg.textContent = message;

    entry.append(num, badge, msg);
    el.traceConsole.appendChild(entry);
    el.traceConsole.scrollTop = el.traceConsole.scrollHeight;
    el.traceCount.textContent = `${state.traceSeq} ${state.traceSeq === 1 ? "Event" : "Events"}`;
  }

  function clearTrace() {
    el.traceConsole.textContent = "";
    state.traceSeq = 0;
    el.traceCount.textContent = "0 Events";
    const entry = document.createElement("div");
    entry.className = "trace-entry trace-info";
    const num = document.createElement("span");
    num.className = "trace-num";
    num.textContent = "[0]";
    const badge = document.createElement("span");
    badge.className = "trace-tag";
    badge.textContent = "INFO";
    const msg = document.createElement("span");
    msg.className = "trace-msg";
    msg.textContent = "Communication trace cleared.";
    entry.append(num, badge, msg);
    el.traceConsole.appendChild(entry);
  }

  function animatePacket(packetEl, direction = "right") {
    if (!packetEl) return;
    packetEl.classList.remove("anim-right", "anim-left");
    void packetEl.offsetWidth; // trigger reflow
    packetEl.classList.add(direction === "left" ? "anim-left" : "anim-right");
  }

  function pulseNode(nodeEl, cls = "active-op", duration = 650) {
    if (!nodeEl) return;
    nodeEl.classList.add(cls);
    window.setTimeout(() => nodeEl.classList.remove(cls), duration);
  }

  function validateCapacity() {
    const raw = el.bufferCapacity.value.trim();
    const val = Number(raw);
    if (!raw || !Number.isInteger(val) || val < MIN_CAPACITY || val > MAX_CAPACITY) {
      el.capacityError.textContent = `Enter a whole number between ${MIN_CAPACITY} and ${MAX_CAPACITY}.`;
      return null;
    }
    el.capacityError.textContent = "";
    return val;
  }

  let lastPostedHeight = 0;

  function notifyParentHeight() {
    if (window.parent && window.parent !== window) {
      const shell = document.querySelector(".sim-shell");
      if (!shell) return;
      const h = Math.ceil(shell.getBoundingClientRect().height);
      if (h > 0 && Math.abs(h - lastPostedHeight) > 2) {
        lastPostedHeight = h;
        window.parent.postMessage({ type: "ipc-sim-height", height: h }, "*");
      }
    }
  }

  /* -------------------- Process Management -------------------- */
  function createProcess(customLabel = "") {
    if (state.processes.length >= MAX_PROCESSES) {
      setBanner(`Maximum limit of ${MAX_PROCESSES} simulated processes reached.`, "warn");
      logTrace(`Process creation rejected (limit ${MAX_PROCESSES}).`, "WARN");
      return null;
    }
    const id = `P${state.nextPid}`;
    state.nextPid += 1;
    const cleaned = customLabel.trim() || `Process ${id}`;
    const proc = {
      id,
      label: cleaned,
      state: "ready",
      operation: "Idle",
    };
    state.processes.push(proc);
    el.processLabel.value = "";
    logTrace(`Process ${id} (${cleaned}) created in Ready state.`, "INFO");
    setBanner(`Created process ${id}.`, "ok");
    renderAll();
    // Auto-select the 2nd process as Peer / Receiver / Reader for convenience
    if (state.processes.length === 2) {
      el.shmPeerSelect.value = id;
      el.mqReceiverSelect.value = id;
      el.pipeReaderSelect.value = id;
      renderAll();
    }
    return proc;
  }

  function removeProcess(pid) {
    const proc = findProcess(pid);
    if (!proc) return;
    if (state.shm.lockOwner === pid) {
      setBanner(`Cannot remove ${pid} while it holds the mutex lock.`, "error");
      logTrace(`Removal blocked: ${pid} currently holds the shared memory mutex.`, "ERROR");
      return;
    }
    state.processes = state.processes.filter((p) => p.id !== pid);
    state.shm.waitQueue = state.shm.waitQueue.filter((id) => id !== pid);
    state.mq.blockedOps = state.mq.blockedOps.filter((op) => op.pid !== pid);
    state.pipe.blockedOps = state.pipe.blockedOps.filter((op) => op.pid !== pid);
    state.stepQueue = state.stepQueue.filter((step) => step.pid !== pid && step.peer !== pid);
    logTrace(`Process ${pid} removed safely.`, "INFO");
    setBanner(`Process ${pid} removed.`, "info");
    renderAll();
  }

  /* -------------------- Initialization & Mechanism Switch -------------------- */
  function switchMechanism(newMech) {
    if (newMech === state.mechanism) return;
    state.mechanism = newMech;
    state.initialized = false;
    state.stepQueue = [];
    state.shm.lockOwner = null;
    state.shm.waitQueue = [];
    state.shm.slots = [];
    state.shm.lastFlash = { index: -1, type: "" };
    state.mq.items = [];
    state.mq.blockedOps = [];
    state.pipe.items = [];
    state.pipe.blockedOps = [];

    // Reset process states back to Ready for the new mechanism
    state.processes.forEach((p) => {
      p.state = "ready";
      p.operation = "Idle";
    });

    logTrace(`Switched IPC mechanism to ${MECH_LABELS[newMech]}. Please click Initialize.`, "INFO");
    setBanner(`Switched to ${MECH_LABELS[newMech]}. Click Initialize to allocate buffer.`, "info");
    renderAll();
  }

  function initializeMechanism() {
    const cap = validateCapacity();
    if (cap === null) {
      setBanner(`Please enter a valid buffer capacity between ${MIN_CAPACITY} and ${MAX_CAPACITY}.`, "error");
      return;
    }
    if (state.processes.length < 2) {
      setBanner("Create at least 2 processes before initializing (or click Quick Demo Setup).", "warn");
      logTrace("Initialization warning: create at least 2 processes for IPC demonstration.", "WARN");
      // Still allow initialization if user wants, or enforce? Wait: enforcing >= 1 is kinder; let's warn if 0
      if (state.processes.length === 0) return;
    }

    state.capacity = cap;
    state.initialized = true;
    state.stepQueue = [];
    state.shm.lockOwner = null;
    state.shm.waitQueue = [];
    state.shm.lastFlash = { index: -1, type: "" };
    state.mq.items = [];
    state.mq.blockedOps = [];
    state.pipe.items = [];
    state.pipe.blockedOps = [];

    state.processes.forEach((p) => {
      p.state = "ready";
      p.operation = "Idle";
    });

    if (state.mechanism === "shared_memory") {
      state.shm.slots = Array.from({ length: cap }, (_, i) => (i === 0 ? "10" : null));
      state.shm.lastAccess = `Segment initialized (${cap} slots; Slot [0] = 10).`;
      logTrace(`Shared memory segment initialized with ${cap} slot(s). Slot [0] seeded with value "10".`, "INFO");
    } else if (state.mechanism === "message_passing") {
      logTrace(`Message queue initialized with capacity ${cap} (${state.commMode.replace("_", "-")} mode).`, "INFO");
    } else {
      logTrace(`FIFO pipe initialized with capacity ${cap} (${state.commMode.replace("_", "-")} mode).`, "INFO");
    }

    setBanner(`${MECH_LABELS[state.mechanism]} initialized with capacity ${cap}.`, "ok");
    renderAll();
  }

  function quickDemoSetup() {
    if (state.processes.length === 0) {
      createProcess(state.mechanism === "pipes" ? "Writer" : "Producer");
      createProcess(state.mechanism === "pipes" ? "Reader" : "Consumer");
    } else if (state.processes.length === 1) {
      createProcess(state.mechanism === "pipes" ? "Reader" : "Consumer");
    }
    initializeMechanism();
  }

  function resetSimulation() {
    state.initialized = false;
    state.nextPid = 1;
    state.msgAutoSeq = 1;
    state.pipeAutoSeq = 1;
    state.processes = [];
    state.stepQueue = [];
    state.shm.slots = [];
    state.shm.lockOwner = null;
    state.shm.waitQueue = [];
    state.shm.lastAccess = "No process accessing shared memory";
    state.shm.lastFlash = { index: -1, type: "" };
    state.mq.items = [];
    state.mq.blockedOps = [];
    state.pipe.items = [];
    state.pipe.blockedOps = [];
    state.raceStats = {
      initial: null,
      delta1: null,
      delta2: null,
      expected: null,
      unsyncValue: null,
      syncValue: null,
    };
    el.capacityError.textContent = "";
    el.raceCompareCard.hidden = true;
    el.shmValueInput.value = "10";
    el.mqMessageInput.value = "MSG-1";
    el.pipeDataInput.value = "DATA-1";
    logTrace("Simulation reset to initial state.", "INFO");
    setBanner("Simulation reset. Create processes and click Initialize to begin again.", "info");
    renderAll();
  }

  /* -------------------- Shared Memory Operations -------------------- */
  function shmRead(pid, slotIdx) {
    if (!state.initialized) {
      setBanner("Initialize Shared Memory first.", "warn");
      return;
    }
    const proc = findProcess(pid);
    if (!proc) return;
    if (slotIdx < 0 || slotIdx >= state.capacity) {
      setBanner("Invalid memory slot selected.", "error");
      return;
    }

    const val = state.shm.slots[slotIdx];
    const displayVal = val === null ? "EMPTY" : val;
    setProcessState(pid, "running", `Reading Slot [${slotIdx}]`);
    state.shm.lastAccess = `${pid} read Slot [${slotIdx}] → ${displayVal}`;
    state.shm.lastFlash = { index: slotIdx, type: "read" };
    animatePacket(pid === getShmNodeAId() ? el.shmPacketA : el.shmPacketB, pid === getShmNodeAId() ? "left" : "right");
    logTrace(`${pid} read shared memory Slot [${slotIdx}] = ${displayVal}.`, "OP");
    setBanner(`${pid} read "${displayVal}" from Slot [${slotIdx}].`, "ok");
    renderAll();

    window.setTimeout(() => {
      if (findProcess(pid) && findProcess(pid).state === "running" && state.shm.lockOwner !== pid) {
        setProcessState(pid, "completed", `Read [${slotIdx}] = ${displayVal}`);
        renderAll();
      }
    }, 450);
  }

  function shmWrite(pid, slotIdx, value) {
    if (!state.initialized) {
      setBanner("Initialize Shared Memory first.", "warn");
      return;
    }
    const proc = findProcess(pid);
    if (!proc) return;
    const cleaned = String(value).trim();
    if (!cleaned) {
      setBanner("Enter a value to write into shared memory.", "warn");
      return;
    }
    if (slotIdx < 0 || slotIdx >= state.capacity) {
      setBanner("Invalid memory slot selected.", "error");
      return;
    }

    if (state.syncEnabled && state.shm.lockOwner && state.shm.lockOwner !== pid) {
      if (!state.shm.waitQueue.includes(pid)) {
        state.shm.waitQueue.push(pid);
      }
      setProcessState(pid, "blocked", `Waiting for Mutex (${state.shm.lockOwner})`);
      logTrace(`${pid} write blocked: Mutex currently held by ${state.shm.lockOwner}.`, "BLOCK");
      setBanner(`${pid} is BLOCKED waiting for Mutex Lock held by ${state.shm.lockOwner}.`, "warn");
      renderAll();
      return;
    }

    setProcessState(pid, "running", `Writing Slot [${slotIdx}]`);
    if (state.syncEnabled) {
      state.shm.lockOwner = pid;
      logTrace(`${pid} acquired Mutex Lock (entered critical section).`, "SYNC");
    }

    state.shm.slots[slotIdx] = cleaned;
    state.shm.lastAccess = `${pid} wrote "${cleaned}" to Slot [${slotIdx}]`;
    state.shm.lastFlash = { index: slotIdx, type: "write" };
    animatePacket(pid === getShmNodeAId() ? el.shmPacketA : el.shmPacketB, pid === getShmNodeAId() ? "right" : "left");
    logTrace(`${pid} wrote "${cleaned}" to shared memory Slot [${slotIdx}].`, "OP");

    if (state.syncEnabled) {
      state.shm.lockOwner = null;
      logTrace(`${pid} released Mutex Lock (exited critical section).`, "SYNC");
    }

    setBanner(`${pid} wrote "${cleaned}" to Slot [${slotIdx}].`, "ok");
    renderAll();

    window.setTimeout(() => {
      if (findProcess(pid) && findProcess(pid).state === "running") {
        setProcessState(pid, "completed", `Wrote [${slotIdx}] = ${cleaned}`);
        renderAll();
      }
    }, 450);
  }

  /* Race Condition / Sync vs Unsync Step-by-Step Generator */
  function loadRaceDemo() {
    if (!state.initialized) {
      setBanner("Initialize Shared Memory before loading the concurrent update demo.", "warn");
      return;
    }
    if (state.processes.length < 2) {
      setBanner("Create at least 2 processes to demonstrate concurrent access.", "warn");
      return;
    }

    const p1 = el.shmProcessSelect.value;
    const p2 = el.shmPeerSelect.value;
    if (!p1 || !p2 || p1 === p2) {
      setBanner("Select two different processes (Active Process and Peer) for the race demo.", "warn");
      return;
    }

    const slotIdx = Number(el.shmSlotSelect.value) || 0;
    const baseRaw = el.shmValueInput.value.trim();
    const baseVal = Number.isFinite(Number(baseRaw)) && baseRaw !== "" ? Number(baseRaw) : 10;
    const d1 = Number(el.shmDelta1.value);
    const d2 = Number(el.shmDelta2.value);
    if (!Number.isFinite(d1) || !Number.isFinite(d2)) {
      setBanner("Enter valid numeric delta values (Δ1 and Δ2).", "error");
      return;
    }

    // Seed slot with initial numeric value so both runs use the exact same starting value
    state.shm.slots[slotIdx] = String(baseVal);
    state.shm.lockOwner = null;
    state.shm.waitQueue = [];
    state.shm.activePair = [p1, p2];
    setProcessState(p1, "ready", `Ready (+${d1})`);
    setProcessState(p2, "ready", `Ready (+${d2})`);

    if (
      state.raceStats.initial !== baseVal ||
      state.raceStats.delta1 !== d1 ||
      state.raceStats.delta2 !== d2
    ) {
      state.raceStats.unsyncValue = null;
      state.raceStats.syncValue = null;
    }
    state.raceStats.initial = baseVal;
    state.raceStats.delta1 = d1;
    state.raceStats.delta2 = d2;
    state.raceStats.expected = baseVal + d1 + d2;
    el.raceCompareCard.hidden = false;

    state.stepQueue = [];
    const syncMode = state.syncEnabled;

    if (!syncMode) {
      // Unsynchronized interleaved execution causing a classic Lost Update race condition
      let reg1 = 0;
      let reg2 = 0;
      state.stepQueue.push(
        {
          pid: p1,
          run: () => {
            reg1 = Number(state.shm.slots[slotIdx]);
            setProcessState(p1, "running", `Read ${reg1} (no lock)`);
            state.shm.lastAccess = `${p1} read Slot [${slotIdx}] = ${reg1} (UNSYNCHRONIZED)`;
            state.shm.lastFlash = { index: slotIdx, type: "read" };
            animatePacket(el.shmPacketA, "left");
            logTrace(`[UNSYNC] ${p1} reads Slot [${slotIdx}] = ${reg1} into local register.`, "OP");
          },
        },
        {
          pid: p2,
          run: () => {
            reg2 = Number(state.shm.slots[slotIdx]);
            setProcessState(p2, "running", `Read ${reg2} (conflict!)`);
            state.shm.lastAccess = `${p2} ALSO read stale Slot [${slotIdx}] = ${reg2}!`;
            state.shm.lastFlash = { index: slotIdx, type: "race" };
            animatePacket(el.shmPacketB, "right");
            logTrace(`[RACE!] ${p2} concurrently reads stale Slot [${slotIdx}] = ${reg2} before ${p1} writes back!`, "RACE");
          },
        },
        {
          pid: p1,
          run: () => {
            const next1 = reg1 + d1;
            state.shm.slots[slotIdx] = String(next1);
            setProcessState(p1, "completed", `Wrote ${next1}`);
            state.shm.lastAccess = `${p1} wrote ${reg1} + ${d1} = ${next1} to Slot [${slotIdx}]`;
            state.shm.lastFlash = { index: slotIdx, type: "write" };
            animatePacket(el.shmPacketA, "right");
            logTrace(`[UNSYNC] ${p1} computes ${reg1} + ${d1} = ${next1} and writes Slot [${slotIdx}].`, "OP");
          },
        },
        {
          pid: p2,
          run: () => {
            const next2 = reg2 + d2;
            state.shm.slots[slotIdx] = String(next2);
            setProcessState(p2, "completed", `Overwrote → ${next2}`);
            state.shm.lastAccess = `RACE CONDITION: ${p2} overwrote Slot [${slotIdx}] with ${next2} (${p1}'s update lost!)`;
            state.shm.lastFlash = { index: slotIdx, type: "race" };
            animatePacket(el.shmPacketB, "left");
            state.raceStats.unsyncValue = next2;
            logTrace(`[RACE!] ${p2} writes ${reg2} + ${d2} = ${next2}, OVERWRITING ${p1}'s update! Expected ${state.raceStats.expected}, Got ${next2}.`, "RACE");
            setBanner(`Race condition detected! Expected ${state.raceStats.expected}, got ${next2} (${p1}'s update was lost). Now toggle Mutex ON and repeat!`, "error");
          },
        }
      );
      logTrace(`Queued 4 UNSYNCHRONIZED steps on Slot [${slotIdx}] (initial=${baseVal}, ${p1}:+${d1}, ${p2}:+${d2}). Click Step Forward or Execute.`, "WARN");
      setBanner("Unsynchronized concurrent update queued. Click Step Forward or Execute to observe the race condition.", "warn");
    } else {
      // Synchronized mutual-exclusion execution preventing lost updates
      let reg1 = 0;
      let reg2 = 0;
      state.stepQueue.push(
        {
          pid: p1,
          run: () => {
            state.shm.lockOwner = p1;
            reg1 = Number(state.shm.slots[slotIdx]);
            setProcessState(p1, "running", `Lock held • Read ${reg1}`);
            state.shm.lastAccess = `${p1} locked mutex and read Slot [${slotIdx}] = ${reg1}`;
            state.shm.lastFlash = { index: slotIdx, type: "read" };
            animatePacket(el.shmPacketA, "left");
            logTrace(`[SYNC] ${p1} acquires Mutex Lock and reads Slot [${slotIdx}] = ${reg1}.`, "SYNC");
          },
        },
        {
          pid: p2,
          run: () => {
            state.shm.waitQueue = [p2];
            setProcessState(p2, "blocked", `Waiting for Mutex`);
            state.shm.lastAccess = `${p2} BLOCKED — ${p1} holds Mutex Lock`;
            logTrace(`[SYNC] ${p2} attempts to enter critical section → BLOCKED (Mutex held by ${p1}).`, "BLOCK");
          },
        },
        {
          pid: p1,
          run: () => {
            const next1 = reg1 + d1;
            state.shm.slots[slotIdx] = String(next1);
            state.shm.lockOwner = null;
            setProcessState(p1, "completed", `Wrote ${next1} • Unlocked`);
            state.shm.lastAccess = `${p1} wrote ${next1} and released Mutex Lock`;
            state.shm.lastFlash = { index: slotIdx, type: "write" };
            animatePacket(el.shmPacketA, "right");
            logTrace(`[SYNC] ${p1} writes ${reg1} + ${d1} = ${next1} and releases Mutex Lock.`, "SYNC");
            // Wake up P2 immediately
            state.shm.waitQueue = [];
            setProcessState(p2, "ready", "Resumed from wait");
            logTrace(`[SYNC] ${p2} wakes up (Ready) to acquire Mutex Lock.`, "RESUME");
          },
        },
        {
          pid: p2,
          run: () => {
            state.shm.lockOwner = p2;
            reg2 = Number(state.shm.slots[slotIdx]);
            const next2 = reg2 + d2;
            state.shm.slots[slotIdx] = String(next2);
            state.shm.lockOwner = null;
            setProcessState(p2, "completed", `Wrote ${next2} • Unlocked`);
            state.shm.lastAccess = `${p2} locked, read ${reg2}, wrote ${next2}, unlocked`;
            state.shm.lastFlash = { index: slotIdx, type: "write" };
            animatePacket(el.shmPacketB, "left");
            state.raceStats.syncValue = next2;
            logTrace(`[SYNC] ${p2} acquires Mutex, reads ${reg2}, writes ${reg2} + ${d2} = ${next2}, releases Mutex. Result matches expected (${state.raceStats.expected})!`, "SYNC");
            setBanner(`Synchronized update succeeded! Final value = ${next2} (matches expected ${state.raceStats.expected}).`, "ok");
          },
        }
      );
      logTrace(`Queued 4 SYNCHRONIZED steps on Slot [${slotIdx}] (initial=${baseVal}, ${p1}:+${d1}, ${p2}:+${d2}). Click Step Forward or Execute.`, "SYNC");
      setBanner("Synchronized (Mutex ON) update queued. Click Step Forward or Execute to watch protected execution.", "info");
    }

    renderAll();
  }

  /* -------------------- Message Passing Operations -------------------- */
  function mqSend(senderId, receiverId, rawText) {
    if (!state.initialized) {
      setBanner("Initialize Message Queue first.", "warn");
      return;
    }
    const sender = findProcess(senderId);
    if (!sender) return;
    const text = rawText.trim() || `MSG-${state.msgAutoSeq}`;

    // Check Full Queue Condition
    if (state.mq.items.length >= state.capacity) {
      if (state.commMode === "blocking") {
        // Avoid duplicate block entry for same process
        if (!state.mq.blockedOps.some((b) => b.pid === senderId)) {
          state.mq.blockedOps.push({ type: "send", pid: senderId, peer: receiverId, payload: text });
        }
        setProcessState(senderId, "blocked", `Blocked: Queue Full ("${text}")`);
        logTrace(`${senderId} attempts send("${text}") → Queue FULL (${state.capacity}/${state.capacity}). ${senderId} BLOCKED.`, "BLOCK");
        setBanner(`Queue FULL! ${senderId} is BLOCKED until a receiver dequeues a message.`, "warn");
      } else {
        setProcessState(senderId, "ready", "send() returned EAGAIN");
        logTrace(`[NON-BLOCKING] ${senderId} send("${text}") returned immediately: Queue FULL (EAGAIN). Process NOT blocked.`, "WARN");
        setBanner(`Non-blocking send returned immediately: Queue is FULL (${state.capacity}/${state.capacity}). ${senderId} remains Ready.`, "warn");
      }
      renderAll();
      return;
    }

    state.mq.items.push({
      id: `M${state.msgAutoSeq++}`,
      from: senderId,
      to: receiverId || "Any",
      text,
    });
    setProcessState(senderId, "running", `Sending "${text}"`);
    animatePacket(el.mqPacketIn, "right");
    logTrace(`${senderId} sends message "${text}" → enqueued (${state.mq.items.length}/${state.capacity}).`, "OP");
    setBanner(`Message "${text}" added to queue by ${senderId}.`, "ok");

    // Advance default input text for convenience
    el.mqMessageInput.value = `MSG-${state.msgAutoSeq}`;

    // Check if any receiver was blocked waiting for a message
    resumeMqBlocked("receive");
    renderAll();

    window.setTimeout(() => {
      if (findProcess(senderId) && findProcess(senderId).state === "running") {
        setProcessState(senderId, "completed", `Sent "${text}"`);
        renderAll();
      }
    }, 450);
  }

  function mqReceive(receiverId) {
    if (!state.initialized) {
      setBanner("Initialize Message Queue first.", "warn");
      return;
    }
    const receiver = findProcess(receiverId);
    if (!receiver) return;

    // Check Empty Queue Condition
    if (state.mq.items.length === 0) {
      if (state.commMode === "blocking") {
        if (!state.mq.blockedOps.some((b) => b.pid === receiverId)) {
          state.mq.blockedOps.push({ type: "receive", pid: receiverId, peer: null, payload: null });
        }
        setProcessState(receiverId, "blocked", "Blocked: Queue Empty");
        logTrace(`${receiverId} attempts receive() → Queue EMPTY (0/${state.capacity}). ${receiverId} BLOCKED.`, "BLOCK");
        setBanner(`Queue EMPTY! ${receiverId} is BLOCKED until a sender enqueues a message.`, "warn");
      } else {
        setProcessState(receiverId, "ready", "receive() returned EAGAIN");
        logTrace(`[NON-BLOCKING] ${receiverId} receive() returned immediately: Queue EMPTY (EAGAIN). Process NOT blocked.`, "WARN");
        setBanner(`Non-blocking receive returned immediately: Queue is EMPTY. ${receiverId} remains Ready.`, "warn");
      }
      renderAll();
      return;
    }

    const msg = state.mq.items.shift();
    setProcessState(receiverId, "running", `Receiving "${msg.text}"`);
    animatePacket(el.mqPacketOut, "right");
    logTrace(`${receiverId} received message "${msg.text}" (from ${msg.from}). Occupancy: ${state.mq.items.length}/${state.capacity}.`, "OP");
    if (state.mq.items.length === 0) {
      logTrace("Message queue is now EMPTY.", "INFO");
    }
    setBanner(`${receiverId} received "${msg.text}" from queue.`, "ok");

    // Check if any sender was blocked waiting for free space
    resumeMqBlocked("send");
    renderAll();

    window.setTimeout(() => {
      if (findProcess(receiverId) && findProcess(receiverId).state === "running") {
        setProcessState(receiverId, "completed", `Received "${msg.text}"`);
        renderAll();
      }
    }, 450);
  }

  function resumeMqBlocked(opType) {
    const idx = state.mq.blockedOps.findIndex((b) => b.type === opType);
    if (idx === -1) return;
    const [pending] = state.mq.blockedOps.splice(idx, 1);
    if (!findProcess(pending.pid)) return;
    logTrace(`${pending.pid} unblocked (${opType} condition now satisfied) → resuming automatically.`, "RESUME");

    if (opType === "send" && state.mq.items.length < state.capacity) {
      state.mq.items.push({
        id: `M${state.msgAutoSeq++}`,
        from: pending.pid,
        to: pending.peer || "Any",
        text: pending.payload,
      });
      setProcessState(pending.pid, "completed", `Resumed & Sent "${pending.payload}"`);
      el.mqMessageInput.value = `MSG-${state.msgAutoSeq}`;
      logTrace(`${pending.pid} completed blocked send("${pending.payload}"). Occupancy: ${state.mq.items.length}/${state.capacity}.`, "OP");
    } else if (opType === "receive" && state.mq.items.length > 0) {
      const msg = state.mq.items.shift();
      setProcessState(pending.pid, "completed", `Resumed & Recv "${msg.text}"`);
      logTrace(`${pending.pid} completed blocked receive() → got "${msg.text}". Occupancy: ${state.mq.items.length}/${state.capacity}.`, "OP");
    } else {
      setProcessState(pending.pid, "ready", "Resumed");
    }
  }

  /* -------------------- Pipe Operations -------------------- */
  function pipeWrite(writerId, readerId, rawText) {
    if (!state.initialized) {
      setBanner("Initialize Pipe buffer first.", "warn");
      return;
    }
    const writer = findProcess(writerId);
    if (!writer) return;
    const text = rawText.trim() || `DATA-${state.pipeAutoSeq}`;

    if (state.pipe.items.length >= state.capacity) {
      if (state.commMode === "blocking") {
        if (!state.pipe.blockedOps.some((b) => b.pid === writerId)) {
          state.pipe.blockedOps.push({ type: "write", pid: writerId, peer: readerId, payload: text });
        }
        setProcessState(writerId, "blocked", `Blocked: Pipe Full ("${text}")`);
        logTrace(`${writerId} attempts write(fd[1], "${text}") → Pipe FULL (${state.capacity}/${state.capacity}). ${writerId} BLOCKED.`, "BLOCK");
        setBanner(`Pipe buffer FULL! ${writerId} is BLOCKED until reader consumes data from fd[0].`, "warn");
      } else {
        setProcessState(writerId, "ready", "write() returned EAGAIN");
        logTrace(`[NON-BLOCKING] ${writerId} write(fd[1], "${text}") returned immediately: Pipe FULL (EAGAIN).`, "WARN");
        setBanner(`Non-blocking pipe write returned immediately: buffer FULL. ${writerId} remains Ready.`, "warn");
      }
      renderAll();
      return;
    }

    state.pipe.items.push({
      id: `D${state.pipeAutoSeq++}`,
      from: writerId,
      to: readerId || "Reader",
      text,
    });
    setProcessState(writerId, "running", `Writing "${text}"`);
    animatePacket(el.pipePacketIn, "right");
    logTrace(`${writerId} wrote "${text}" into pipe fd[1] (${state.pipe.items.length}/${state.capacity}).`, "OP");
    setBanner(`Data "${text}" written into FIFO pipe by ${writerId}.`, "ok");
    el.pipeDataInput.value = `DATA-${state.pipeAutoSeq}`;

    resumePipeBlocked("read");
    renderAll();

    window.setTimeout(() => {
      if (findProcess(writerId) && findProcess(writerId).state === "running") {
        setProcessState(writerId, "completed", `Wrote "${text}"`);
        renderAll();
      }
    }, 450);
  }

  function pipeRead(readerId) {
    if (!state.initialized) {
      setBanner("Initialize Pipe buffer first.", "warn");
      return;
    }
    const reader = findProcess(readerId);
    if (!reader) return;

    if (state.pipe.items.length === 0) {
      if (state.commMode === "blocking") {
        if (!state.pipe.blockedOps.some((b) => b.pid === readerId)) {
          state.pipe.blockedOps.push({ type: "read", pid: readerId, peer: null, payload: null });
        }
        setProcessState(readerId, "blocked", "Blocked: Pipe Empty");
        logTrace(`${readerId} attempts read(fd[0]) → Pipe EMPTY (0/${state.capacity}). ${readerId} BLOCKED.`, "BLOCK");
        setBanner(`Pipe EMPTY! ${readerId} is BLOCKED waiting for data on fd[0].`, "warn");
      } else {
        setProcessState(readerId, "ready", "read() returned EAGAIN");
        logTrace(`[NON-BLOCKING] ${readerId} read(fd[0]) returned immediately: Pipe EMPTY (EAGAIN).`, "WARN");
        setBanner(`Non-blocking pipe read returned immediately: buffer EMPTY. ${readerId} remains Ready.`, "warn");
      }
      renderAll();
      return;
    }

    const token = state.pipe.items.shift();
    setProcessState(readerId, "running", `Reading "${token.text}"`);
    animatePacket(el.pipePacketOut, "right");
    logTrace(`${readerId} read "${token.text}" from pipe fd[0] (FIFO order). Occupancy: ${state.pipe.items.length}/${state.capacity}.`, "OP");
    if (state.pipe.items.length === 0) {
      logTrace("Pipe buffer is now EMPTY.", "INFO");
    }
    setBanner(`${readerId} read "${token.text}" from pipe fd[0].`, "ok");

    resumePipeBlocked("write");
    renderAll();

    window.setTimeout(() => {
      if (findProcess(readerId) && findProcess(readerId).state === "running") {
        setProcessState(readerId, "completed", `Read "${token.text}"`);
        renderAll();
      }
    }, 450);
  }

  function resumePipeBlocked(opType) {
    const idx = state.pipe.blockedOps.findIndex((b) => b.type === opType);
    if (idx === -1) return;
    const [pending] = state.pipe.blockedOps.splice(idx, 1);
    if (!findProcess(pending.pid)) return;
    logTrace(`${pending.pid} unblocked (pipe ${opType} condition satisfied) → resuming automatically.`, "RESUME");

    if (opType === "write" && state.pipe.items.length < state.capacity) {
      state.pipe.items.push({
        id: `D${state.pipeAutoSeq++}`,
        from: pending.pid,
        to: pending.peer || "Reader",
        text: pending.payload,
      });
      setProcessState(pending.pid, "completed", `Resumed & Wrote "${pending.payload}"`);
      el.pipeDataInput.value = `DATA-${state.pipeAutoSeq}`;
      logTrace(`${pending.pid} completed blocked write("${pending.payload}"). Occupancy: ${state.pipe.items.length}/${state.capacity}.`, "OP");
    } else if (opType === "read" && state.pipe.items.length > 0) {
      const token = state.pipe.items.shift();
      setProcessState(pending.pid, "completed", `Resumed & Read "${token.text}"`);
      logTrace(`${pending.pid} completed blocked read() → got "${token.text}". Occupancy: ${state.pipe.items.length}/${state.capacity}.`, "OP");
    } else {
      setProcessState(pending.pid, "ready", "Resumed");
    }
  }

  /* -------------------- Step Forward & Execute -------------------- */
  function stepForward() {
    if (state.stepQueue.length === 0) {
      setBanner("No queued step. Click Load Concurrent Update (Shared Memory) or use direct Read/Write/Send/Receive buttons.", "info");
      return;
    }
    const nextStep = state.stepQueue.shift();
    nextStep.run();
    renderAll();
  }

  function executeAll() {
    if (!state.initialized) {
      setBanner("Please initialize the IPC mechanism first.", "warn");
      return;
    }
    if (state.stepQueue.length > 0) {
      if (state.isAutoRunning) return;
      state.isAutoRunning = true;
      updateControlStates();
      const tick = () => {
        if (state.stepQueue.length === 0) {
          state.isAutoRunning = false;
          updateControlStates();
          return;
        }
        stepForward();
        if (state.stepQueue.length > 0) {
          window.setTimeout(tick, 750);
        } else {
          state.isAutoRunning = false;
          updateControlStates();
        }
      };
      tick();
      return;
    }

    // If no multi-step sequence is queued, Execute triggers the primary operation for the active mechanism
    if (state.mechanism === "shared_memory") {
      shmWrite(el.shmProcessSelect.value, Number(el.shmSlotSelect.value) || 0, el.shmValueInput.value);
    } else if (state.mechanism === "message_passing") {
      mqSend(el.mqSenderSelect.value, el.mqReceiverSelect.value, el.mqMessageInput.value);
    } else {
      pipeWrite(el.pipeWriterSelect.value, el.pipeReaderSelect.value, el.pipeDataInput.value);
    }
  }

  /* -------------------- Rendering Functions -------------------- */
  function getShmNodeAId() {
    return el.shmProcessSelect.value || (state.processes[0] && state.processes[0].id) || "—";
  }

  function getCurrentOccupancy() {
    if (!state.initialized) return 0;
    if (state.mechanism === "shared_memory") {
      return state.shm.slots.filter((v) => v !== null).length;
    }
    if (state.mechanism === "message_passing") return state.mq.items.length;
    return state.pipe.items.length;
  }

  function populateSelect(selectEl, options, preferredValue) {
    const current = preferredValue !== undefined ? preferredValue : selectEl.value;
    selectEl.textContent = "";
    if (options.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "— None —";
      selectEl.appendChild(opt);
      return;
    }
    options.forEach(({ value, label }) => {
      const opt = document.createElement("option");
      opt.value = value;
      opt.textContent = label;
      selectEl.appendChild(opt);
    });
    if (options.some((o) => String(o.value) === String(current))) {
      selectEl.value = current;
    }
  }

  function renderSelectors() {
    const procOptions = state.processes.map((p) => ({
      value: p.id,
      label: `${p.id} (${p.state})`,
    }));

    const firstId = state.processes[0] ? state.processes[0].id : "";
    const secondId = state.processes[1] ? state.processes[1].id : firstId;

    populateSelect(el.shmProcessSelect, procOptions, el.shmProcessSelect.value || firstId);
    populateSelect(el.shmPeerSelect, procOptions, el.shmPeerSelect.value || secondId);
    populateSelect(el.mqSenderSelect, procOptions, el.mqSenderSelect.value || firstId);
    populateSelect(el.mqReceiverSelect, procOptions, el.mqReceiverSelect.value || secondId);
    populateSelect(el.pipeWriterSelect, procOptions, el.pipeWriterSelect.value || firstId);
    populateSelect(el.pipeReaderSelect, procOptions, el.pipeReaderSelect.value || secondId);

    const slotOptions = [];
    const cap = state.initialized ? state.capacity : 0;
    for (let i = 0; i < cap; i += 1) {
      slotOptions.push({ value: String(i), label: `Slot [${i}]` });
    }
    populateSelect(el.shmSlotSelect, slotOptions, el.shmSlotSelect.value || "0");
  }

  function renderProcessPanel() {
    el.processCount.textContent = `${state.processes.length} ${state.processes.length === 1 ? "Process" : "Processes"}`;
    el.processList.textContent = "";

    if (state.processes.length === 0) {
      const p = document.createElement("p");
      p.className = "empty-state";
      p.innerHTML = "No processes created yet. Click <strong>Create Process</strong> or <strong>Quick Demo Setup</strong>.";
      el.processList.appendChild(p);
      return;
    }

    state.processes.forEach((proc) => {
      const card = document.createElement("div");
      card.className = `proc-card state-${proc.state}`;

      const meta = document.createElement("div");
      meta.className = "proc-meta";

      const titleRow = document.createElement("div");
      titleRow.className = "proc-title-row";
      const pid = document.createElement("span");
      pid.className = "proc-pid";
      pid.textContent = proc.id;
      const lbl = document.createElement("span");
      lbl.className = "proc-label";
      lbl.textContent = proc.label !== `Process ${proc.id}` ? proc.label : "";
      titleRow.append(pid, lbl);

      const op = document.createElement("div");
      op.className = "proc-op";
      op.textContent = proc.operation;

      meta.append(titleRow, op);

      const right = document.createElement("div");
      right.className = "proc-right";

      const badge = document.createElement("span");
      badge.className = `state-badge ${proc.state}`;
      badge.textContent = proc.state;

      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "btn-remove-proc";
      rmBtn.title = `Remove ${proc.id}`;
      rmBtn.setAttribute("aria-label", `Remove process ${proc.id}`);
      rmBtn.textContent = "×";
      rmBtn.disabled = state.shm.lockOwner === proc.id || state.isAutoRunning;
      rmBtn.addEventListener("click", () => removeProcess(proc.id));

      right.append(badge, rmBtn);
      card.append(meta, right);
      el.processList.appendChild(card);
    });
  }

  function renderMetrics() {
    const cap = state.initialized ? state.capacity : 0;
    const occ = getCurrentOccupancy();
    const avail = Math.max(0, cap - occ);
    const pct = cap > 0 ? Math.round((occ / cap) * 100) : 0;

    el.metricCapacity.textContent = String(cap);
    el.metricOccupancy.textContent = String(occ);
    el.metricAvailable.textContent = String(avail);

    if (state.mechanism === "shared_memory") {
      el.metricMode.textContent = state.syncEnabled ? "Mutex ON" : "Mutex OFF";
    } else {
      el.metricMode.textContent = state.commMode === "blocking" ? "Blocking" : "Non-block";
    }

    el.occupancyFill.style.width = `${pct}%`;
    el.occupancyFill.classList.toggle("is-full", cap > 0 && occ >= cap);
    el.occupancyText.textContent = `${occ} / ${cap} slots used (${pct}%)`;

    el.initStatusPill.textContent = state.initialized ? "Initialized" : "Not Initialized";
    el.initStatusPill.className = `status-pill ${state.initialized ? "pill-ready" : "pill-idle"}`;

    if (!state.initialized) {
      el.bufferStatePill.textContent = "Unallocated";
      el.bufferStatePill.className = "status-pill pill-idle";
    } else if (occ === 0) {
      el.bufferStatePill.textContent = "Empty";
      el.bufferStatePill.className = "status-pill pill-empty";
    } else if (occ >= cap) {
      el.bufferStatePill.textContent = "Full";
      el.bufferStatePill.className = "status-pill pill-full";
    } else {
      el.bufferStatePill.textContent = "Active";
      el.bufferStatePill.className = "status-pill pill-neutral";
    }
  }

  function renderWaitChips(container, list) {
    container.textContent = "";
    if (!list || list.length === 0) {
      container.textContent = "None";
      return;
    }
    list.forEach((txt) => {
      const chip = document.createElement("span");
      chip.className = "wait-chip";
      chip.textContent = txt;
      container.appendChild(chip);
    });
  }

  function renderSharedMemoryView() {
    const pA = findProcess(el.shmProcessSelect.value);
    const pB = findProcess(el.shmPeerSelect.value);
    el.shmNodeAId.textContent = pA ? pA.id : "—";
    el.shmNodeAState.textContent = pA ? pA.state : "None";
    el.shmNodeA.classList.toggle("is-blocked", Boolean(pA && pA.state === "blocked"));
    el.shmNodeA.classList.toggle("active-op", Boolean(pA && pA.state === "running"));

    el.shmNodeBId.textContent = pB ? pB.id : "—";
    el.shmNodeBState.textContent = pB ? pB.state : "None";
    el.shmNodeB.classList.toggle("is-blocked", Boolean(pB && pB.state === "blocked"));
    el.shmNodeB.classList.toggle("active-op", Boolean(pB && pB.state === "running"));

    if (!state.syncEnabled) {
      el.shmLockBadge.textContent = "Mutex: DISABLED (Race Risk!)";
      el.shmLockBadge.className = "lock-badge danger";
    } else if (state.shm.lockOwner) {
      el.shmLockBadge.textContent = `Mutex: LOCKED by ${state.shm.lockOwner}`;
      el.shmLockBadge.className = "lock-badge locked";
    } else {
      el.shmLockBadge.textContent = "Mutex: UNLOCKED";
      el.shmLockBadge.className = "lock-badge unlocked";
    }
    el.shmAccessInfo.textContent = state.shm.lastAccess;

    el.shmSlots.textContent = "";
    if (!state.initialized) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "Initialize Shared Memory to allocate slots.";
      el.shmSlots.appendChild(empty);
    } else {
      state.shm.slots.forEach((val, idx) => {
        const slot = document.createElement("div");
        slot.className = `mem-slot${val !== null ? " filled" : ""}`;
        if (state.shm.lastFlash.index === idx) {
          if (state.shm.lastFlash.type === "read") slot.classList.add("flash-read");
          else if (state.shm.lastFlash.type === "write") slot.classList.add("flash-write");
          else if (state.shm.lastFlash.type === "race") slot.classList.add("flash-race");
        }
        const iEl = document.createElement("span");
        iEl.className = "slot-idx";
        iEl.textContent = `[${idx}]`;
        const vEl = document.createElement("span");
        vEl.className = val !== null ? "slot-val" : "slot-val slot-empty-label";
        vEl.textContent = val !== null ? val : "EMPTY";
        slot.append(iEl, vEl);
        el.shmSlots.appendChild(slot);
      });
    }

    renderWaitChips(el.shmWaitList, state.shm.waitQueue);

    // Update Race Comparison Card if visible
    if (!el.raceCompareCard.hidden) {
      el.expectedResult.textContent = state.raceStats.expected !== null ? String(state.raceStats.expected) : "—";
      el.expectedDetail.textContent = `${state.raceStats.initial} + (${state.raceStats.delta1}) + (${state.raceStats.delta2})`;
      el.unsyncResult.textContent = state.raceStats.unsyncValue !== null ? String(state.raceStats.unsyncValue) : "—";
      el.unsyncDetail.textContent =
        state.raceStats.unsyncValue !== null
          ? state.raceStats.unsyncValue !== state.raceStats.expected
            ? "Lost update! Race condition occurred."
            : "No conflict detected"
          : "Turn Mutex OFF & run demo";
      el.syncResult.textContent = state.raceStats.syncValue !== null ? String(state.raceStats.syncValue) : "—";
      el.syncDetail.textContent =
        state.raceStats.syncValue !== null
          ? state.raceStats.syncValue === state.raceStats.expected
            ? "Matches expected value safely."
            : "Mismatch"
          : "Turn Mutex ON & run demo";

      if (state.raceStats.unsyncValue !== null && state.raceStats.syncValue !== null) {
        el.raceSummaryTag.textContent = "Comparison Complete";
        el.raceSummaryTag.className = "status-pill pill-ready";
      } else {
        el.raceSummaryTag.textContent = "Run Both Modes";
        el.raceSummaryTag.className = "status-pill pill-neutral";
      }
    }
  }

  function renderMessageQueueView() {
    const sender = findProcess(el.mqSenderSelect.value);
    const receiver = findProcess(el.mqReceiverSelect.value);
    el.mqSenderId.textContent = sender ? sender.id : "—";
    el.mqSenderState.textContent = sender ? sender.state : "None";
    el.mqSenderNode.classList.toggle("is-blocked", Boolean(sender && sender.state === "blocked"));
    el.mqSenderNode.classList.toggle("active-op", Boolean(sender && sender.state === "running"));

    el.mqReceiverId.textContent = receiver ? receiver.id : "—";
    el.mqReceiverState.textContent = receiver ? receiver.state : "None";
    el.mqReceiverNode.classList.toggle("is-blocked", Boolean(receiver && receiver.state === "blocked"));
    el.mqReceiverNode.classList.toggle("active-op", Boolean(receiver && receiver.state === "running"));

    el.mqSlots.textContent = "";
    if (!state.initialized) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "Initialize Message Queue to allocate slots.";
      el.mqSlots.appendChild(empty);
    } else {
      for (let i = 0; i < state.capacity; i += 1) {
        const item = state.mq.items[i];
        const slot = document.createElement("div");
        slot.className = `buf-slot${item ? " filled slot-enter" : ""}`;
        const idx = document.createElement("span");
        idx.className = "slot-idx";
        idx.textContent = item ? `${item.from}→` : `Q[${i}]`;
        const val = document.createElement("span");
        val.className = item ? "slot-val" : "slot-val slot-empty-label";
        val.textContent = item ? item.text : "Free";
        slot.append(idx, val);
        el.mqSlots.appendChild(slot);
      }
    }

    renderWaitChips(
      el.mqWaitList,
      state.mq.blockedOps.map((b) => `${b.pid} (${b.type})`)
    );
  }

  function renderPipesView() {
    const writer = findProcess(el.pipeWriterSelect.value);
    const reader = findProcess(el.pipeReaderSelect.value);
    el.pipeWriterId.textContent = writer ? writer.id : "—";
    el.pipeWriterState.textContent = writer ? writer.state : "None";
    el.pipeWriterNode.classList.toggle("is-blocked", Boolean(writer && writer.state === "blocked"));
    el.pipeWriterNode.classList.toggle("active-op", Boolean(writer && writer.state === "running"));

    el.pipeReaderId.textContent = reader ? reader.id : "—";
    el.pipeReaderState.textContent = reader ? reader.state : "None";
    el.pipeReaderNode.classList.toggle("is-blocked", Boolean(reader && reader.state === "blocked"));
    el.pipeReaderNode.classList.toggle("active-op", Boolean(reader && reader.state === "running"));

    el.pipeSlots.textContent = "";
    if (!state.initialized) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "Initialize Pipe to allocate buffer slots.";
      el.pipeSlots.appendChild(empty);
    } else {
      for (let i = 0; i < state.capacity; i += 1) {
        const item = state.pipe.items[i];
        const slot = document.createElement("div");
        slot.className = `buf-slot${item ? " filled slot-enter" : ""}`;
        const idx = document.createElement("span");
        idx.className = "slot-idx";
        idx.textContent = item ? item.id : `[${i}]`;
        const val = document.createElement("span");
        val.className = item ? "slot-val" : "slot-val slot-empty-label";
        val.textContent = item ? item.text : "Empty";
        slot.append(idx, val);
        el.pipeSlots.appendChild(slot);
      }
    }

    renderWaitChips(
      el.pipeWaitList,
      state.pipe.blockedOps.map((b) => `${b.pid} (${b.type})`)
    );
  }

  function updateControlStates() {
    const m = state.mechanism;
    const ready = state.initialized && state.processes.length > 0 && !state.isAutoRunning;
    const twoProcs = state.initialized && state.processes.length >= 2 && !state.isAutoRunning;

    el.activeMechBadge.textContent = MECH_LABELS[m];

    // Show/hide mechanism specific config & views
    el.syncGroup.hidden = m !== "shared_memory";
    el.commModeGroup.hidden = m === "shared_memory";

    el.viewSharedMemory.hidden = m !== "shared_memory";
    el.viewMessagePassing.hidden = m !== "message_passing";
    el.viewPipes.hidden = m !== "pipes";

    el.ctrlSharedMemory.hidden = m !== "shared_memory";
    el.ctrlMessagePassing.hidden = m !== "message_passing";
    el.ctrlPipes.hidden = m !== "pipes";

    el.commModeHelp.textContent =
      state.commMode === "blocking"
        ? "Sender blocks when full; receiver blocks when empty."
        : "Returns immediately with EAGAIN if buffer is full or empty.";

    el.syncHelp.textContent = state.syncEnabled
      ? "Enabled: critical section protected by mutual exclusion."
      : "Disabled: concurrent access may trigger lost-update race conditions.";

    // Enable/disable controls strictly by simulation state
    el.btnShmRead.disabled = !ready;
    el.btnShmWrite.disabled = !ready;
    el.btnLoadRaceDemo.disabled = !twoProcs;

    el.btnMqSend.disabled = !ready;
    el.btnMqReceive.disabled = !ready;

    el.btnPipeWrite.disabled = !ready;
    el.btnPipeRead.disabled = !ready;

    el.btnStepForward.disabled = state.stepQueue.length === 0 || state.isAutoRunning;
    el.btnExecute.disabled = !ready;

    el.stepQueueBadge.textContent = `${state.stepQueue.length} Pending ${state.stepQueue.length === 1 ? "Step" : "Steps"}`;
  }

  function renderAll() {
    renderSelectors();
    renderProcessPanel();
    renderMetrics();
    renderSharedMemoryView();
    renderMessageQueueView();
    renderPipesView();
    updateControlStates();
    notifyParentHeight();
  }

  /* -------------------- Event Binding -------------------- */
  function bindEvents() {
    el.ipcMechanism.addEventListener("change", (e) => switchMechanism(e.target.value));

    el.commMode.addEventListener("change", (e) => {
      state.commMode = e.target.value;
      logTrace(`Communication mode changed to ${state.commMode === "blocking" ? "Blocking" : "Non-blocking"}.`, "INFO");
      renderAll();
    });

    el.syncToggle.addEventListener("change", (e) => {
      state.syncEnabled = e.target.checked;
      state.shm.lockOwner = null;
      state.stepQueue = [];
      logTrace(
        state.syncEnabled
          ? "Shared memory synchronization ENABLED (Mutex lock active)."
          : "Shared memory synchronization DISABLED (race conditions possible).",
        state.syncEnabled ? "SYNC" : "WARN"
      );
      setBanner(
        state.syncEnabled
          ? "Mutex synchronization enabled. Load Concurrent Update to test protected access."
          : "Mutex synchronization disabled! Load Concurrent Update to observe a race condition.",
        state.syncEnabled ? "ok" : "warn"
      );
      renderAll();
    });

    el.bufferCapacity.addEventListener("input", validateCapacity);
    el.btnInit.addEventListener("click", initializeMechanism);
    el.btnCreateProcess.addEventListener("click", () => createProcess(el.processLabel.value));
    el.processLabel.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        createProcess(el.processLabel.value);
      }
    });
    el.btnQuickSetup.addEventListener("click", quickDemoSetup);
    el.btnReset.addEventListener("click", resetSimulation);

    // Shared memory controls
    el.shmProcessSelect.addEventListener("change", renderAll);
    el.shmPeerSelect.addEventListener("change", renderAll);
    el.btnShmRead.addEventListener("click", () => shmRead(el.shmProcessSelect.value, Number(el.shmSlotSelect.value) || 0));
    el.btnShmWrite.addEventListener("click", () =>
      shmWrite(el.shmProcessSelect.value, Number(el.shmSlotSelect.value) || 0, el.shmValueInput.value)
    );
    el.btnLoadRaceDemo.addEventListener("click", loadRaceDemo);

    // Message passing controls
    el.mqSenderSelect.addEventListener("change", renderAll);
    el.mqReceiverSelect.addEventListener("change", renderAll);
    el.btnMqSend.addEventListener("click", () =>
      mqSend(el.mqSenderSelect.value, el.mqReceiverSelect.value, el.mqMessageInput.value)
    );
    el.btnMqReceive.addEventListener("click", () => mqReceive(el.mqReceiverSelect.value));

    // Pipe controls
    el.pipeWriterSelect.addEventListener("change", renderAll);
    el.pipeReaderSelect.addEventListener("change", renderAll);
    el.btnPipeWrite.addEventListener("click", () =>
      pipeWrite(el.pipeWriterSelect.value, el.pipeReaderSelect.value, el.pipeDataInput.value)
    );
    el.btnPipeRead.addEventListener("click", () => pipeRead(el.pipeReaderSelect.value));

    // Execution & trace
    el.btnStepForward.addEventListener("click", stepForward);
    el.btnExecute.addEventListener("click", executeAll);
    el.btnClearTrace.addEventListener("click", clearTrace);

    window.addEventListener("resize", notifyParentHeight);
    window.addEventListener("message", (event) => {
      if (event.data && event.data.type === "ipc-sim-request-height") {
        lastPostedHeight = 0;
        notifyParentHeight();
      }
    });
  }

  /* -------------------- Boot -------------------- */
  function init() {
    if (window.self !== window.top || new URLSearchParams(window.location.search).get("embed") === "1") {
      document.body.classList.add("embedded");
    }
    cacheElements();
    bindEvents();
    renderAll();
    if (typeof ResizeObserver === "function") {
      const shell = document.querySelector(".sim-shell");
      if (shell) {
        new ResizeObserver(notifyParentHeight).observe(shell);
      }
    }
    logTrace("Simulator loaded. Click Quick Demo Setup or create processes manually.", "INFO");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
