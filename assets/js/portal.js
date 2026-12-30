/* =====================================================================
   Virtual Labs Phase-3 Portal Controller (ES6)
   Handles sidebar navigation, desktop collapse / mobile drawer,
   Pretest/Posttest quizzes, URL hash routing, star rating, Rate Me &
   Report a Bug modals, Feedback form, and simulator iframe height sync.
   ===================================================================== */

(function () {
  "use strict";

  /* Quiz bank synced identically with experiment/pretest.json & experiment/posttest.json
     so quizzes run cleanly even when opened directly over file:// without CORS errors. */
  const FALLBACK_QUIZZES = {
    pretest: {
      questions: [
        {
          question: "What is a process in an Operating System?",
          answers: {
            a: "A passive file stored permanently on a hard disk",
            b: "A program in execution with its own address space and resources",
            c: "A hardware register inside the CPU arithmetic logic unit",
            d: "A compiler directive used during code generation",
          },
          explanations: {
            a: "A program on disk is passive; once loaded into memory and scheduled for execution, it becomes a process.",
            b: "Correct! A process is an active program in execution with its own code, data, stack, heap, and PCB.",
            c: "Hardware registers are temporary CPU storage locations, not processes.",
            d: "Compiler directives guide translation at compile time rather than representing runtime execution.",
          },
          correctAnswer: "b",
        },
        {
          question: "Why do operating systems isolate the address spaces of separate processes by default?",
          answers: {
            a: "To slow down all user applications intentionally",
            b: "To ensure memory protection and prevent one process from corrupting another",
            c: "To eliminate the need for CPU scheduling",
            d: "To allow every process to overwrite kernel instructions directly",
          },
          explanations: {
            a: "Protection exists for security and reliability, not to slow down applications.",
            b: "Correct! Address space isolation protects processes and the OS kernel from accidental or malicious interference.",
            c: "CPU scheduling is still needed regardless of memory isolation.",
            d: "Processes are strictly prevented from directly overwriting kernel memory.",
          },
          correctAnswer: "b",
        },
        {
          question: "Which data structure operates strictly on the First-In, First-Out (FIFO) principle?",
          answers: {
            a: "Stack",
            b: "Queue",
            c: "Binary Search Tree",
            d: "Hash Table",
          },
          explanations: {
            a: "A stack operates on LIFO (Last-In, First-Out).",
            b: "Correct! In a queue, the first element inserted is always the first element removed (FIFO).",
            c: "A binary search tree organizes elements by key ordering, not arrival order.",
            d: "A hash table stores key-value pairs by hash index, not FIFO order.",
          },
          correctAnswer: "b",
        },
        {
          question: "Which of the following is a valid reason for cooperating processes to use Inter-process Communication (IPC)?",
          answers: {
            a: "Information sharing, modularity, and computation speedup",
            b: "Removing the operating system kernel entirely",
            c: "Increasing hard disk fragmentation",
            d: "Disabling multi-core execution",
          },
          explanations: {
            a: "Correct! IPC enables data sharing, modular software design, convenience, and parallel speedup.",
            b: "IPC relies on operating system mechanisms rather than removing the kernel.",
            c: "Disk fragmentation is unrelated to IPC.",
            d: "Cooperating processes actually take advantage of multi-core execution.",
          },
          correctAnswer: "a",
        },
        {
          question: "In which process state is a process waiting for an external event such as data arrival or buffer availability?",
          answers: {
            a: "Running",
            b: "Ready",
            c: "Blocked (Waiting)",
            d: "Terminated",
          },
          explanations: {
            a: "A running process is actively executing on a CPU core.",
            b: "A ready process has all needed resources except the CPU itself.",
            c: "Correct! A blocked process cannot proceed until the awaited event or resource becomes available.",
            d: "A terminated process has finished execution and cannot wait for new data.",
          },
          correctAnswer: "c",
        },
      ],
    },
    posttest: {
      questions: [
        {
          question: "Which IPC mechanism typically offers the fastest data transfer after initialization because it avoids copying data through the kernel on every operation?",
          answers: {
            a: "Shared Memory",
            b: "Anonymous Pipes",
            c: "Message Queues",
            d: "Network Sockets",
          },
          explanations: {
            a: "Correct! After the kernel maps the shared memory segment, processes read and write directly in user memory.",
            b: "Pipes copy data from user space into a kernel buffer and back out to the reader.",
            c: "Message queues require kernel-mediated copy operations on each send and receive.",
            d: "Sockets incur protocol stack and kernel buffer copying overhead.",
          },
          correctAnswer: "a",
        },
        {
          question: "What happens in a Blocking message queue when a sender tries to send a message while the queue is completely full?",
          answers: {
            a: "The oldest message is silently deleted",
            b: "The sender process is blocked until a receiver frees space in the queue",
            c: "The operating system crashes with a kernel panic",
            d: "The queue automatically expands to infinite capacity",
          },
          explanations: {
            a: "Standard blocking message queues do not silently discard unread messages.",
            b: "Correct! In blocking mode, the sender enters the Blocked state and resumes when space becomes available.",
            c: "A full IPC queue is a normal condition handled safely by the kernel.",
            d: "Message queues have bounded capacity to protect system memory.",
          },
          correctAnswer: "b",
        },
        {
          question: "How does a classic POSIX anonymous pipe handle the direction and ordering of data?",
          answers: {
            a: "Bidirectional and LIFO",
            b: "Unidirectional and FIFO",
            c: "Bidirectional and random access",
            d: "Unidirectional and priority-based",
          },
          explanations: {
            a: "Anonymous pipes are unidirectional and FIFO, not bidirectional or LIFO.",
            b: "Correct! Data written to the write end (fd[1]) is read in strict FIFO order from the read end (fd[0]).",
            c: "Pipes do not support random index access or native bidirectional traffic on one pipe.",
            d: "Pipes do not reorder bytes by priority.",
          },
          correctAnswer: "b",
        },
        {
          question: "What causes a race condition in shared memory communication?",
          answers: {
            a: "Using a buffer capacity greater than 4 slots",
            b: "Selecting non-blocking mode in a message queue",
            c: "Multiple processes reading and modifying shared data concurrently without synchronization",
            d: "Resetting the simulation trace log",
          },
          explanations: {
            a: "Buffer capacity alone does not cause race conditions.",
            b: "Non-blocking mode changes waiting behavior, not mutual exclusion on shared memory.",
            c: "Correct! Without mutual exclusion, overlapping read-modify-write sequences cause lost or corrupted updates.",
            d: "Clearing a log has no effect on concurrent data access.",
          },
          correctAnswer: "c",
        },
        {
          question: "What is the behavior of a Non-blocking read operation on an empty pipe or message queue?",
          answers: {
            a: "The reader sleeps permanently until the system reboots",
            b: "The operation returns immediately with a status indicating no data is available",
            c: "The reader allocates a duplicate pipe automatically",
            d: "The kernel terminates the reader process with an error",
          },
          explanations: {
            a: "That describes an unawakened blocking read, not a non-blocking read.",
            b: "Correct! Non-blocking calls return immediately (e.g., EAGAIN / EWOULDBLOCK) without blocking the process.",
            c: "No duplicate pipe is created.",
            d: "Empty reads in non-blocking mode simply return a status notification rather than terminating the process.",
          },
          correctAnswer: "b",
        },
      ],
    },
  };

  const VALID_SECTIONS = [
    "aim",
    "theory",
    "pretest",
    "procedure",
    "simulation",
    "posttest",
    "assignment",
    "references",
    "contributors",
    "feedback",
  ];

  const STORAGE_KEY_RATING = "ipc_vlab_rating";
  const STORAGE_KEY_FEEDBACK = "ipc_vlab_feedback";
  const STORAGE_KEY_BUGS = "ipc_vlab_bugs";

  let currentRating = 0;
  let toastTimer = null;

  /* -------------------- Utilities -------------------- */
  function showToast(message) {
    const toast = document.getElementById("vlToast");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3200);
  }

  function safeReadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function safeWriteStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota or restricted-mode errors
    }
  }

  /* -------------------- Navigation -------------------- */
  function showSection(sectionId, updateHash = true) {
    const id = VALID_SECTIONS.includes(sectionId) ? sectionId : "aim";

    document.querySelectorAll(".vl-section").forEach((sec) => {
      sec.classList.toggle("is-active", sec.id === `section-${id}`);
    });

    document.querySelectorAll(".vl-nav-link").forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("data-section") === id);
    });

    if (updateHash && window.location.hash !== `#${id}`) {
      history.replaceState(null, "", `#${id}`);
    }

    if (id === "simulation") {
      const frame = document.getElementById("simFrame");
      if (frame && frame.contentWindow) {
        frame.contentWindow.postMessage({ type: "ipc-sim-request-height" }, "*");
      }
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeDrawer() {
    const backdrop = document.getElementById("sidebarBackdrop");
    if (backdrop) backdrop.hidden = true;
  }

  function toggleSidebar() {
    const layout = document.getElementById("vlLayout");
    const collapsed = layout.classList.toggle("is-sidebar-collapsed");
    document.getElementById("menuToggle").setAttribute("aria-expanded", String(!collapsed));
  }

  /* -------------------- Stars & Modals -------------------- */
  function paintStars(container, count, hoverCount = 0) {
    if (!container) return;
    const active = hoverCount || count;
    container.querySelectorAll(".vl-star-btn").forEach((btn) => {
      const val = Number(btn.getAttribute("data-star"));
      btn.classList.toggle("is-filled", val <= active && hoverCount === 0);
      btn.classList.toggle("is-hover", val <= hoverCount && hoverCount > 0);
    });
  }

  function setRating(val) {
    currentRating = val;
    safeWriteStorage(STORAGE_KEY_RATING, val);
    paintStars(document.getElementById("headerStars"), currentRating);
    paintStars(document.getElementById("modalStars"), currentRating);
    const select = document.getElementById("fb-rating");
    if (select && val >= 1 && val <= 5) select.value = String(val);
  }

  function wireStarGroup(containerId, onSelect) {
    const group = document.getElementById(containerId);
    if (!group) return;
    group.querySelectorAll(".vl-star-btn").forEach((btn) => {
      const val = Number(btn.getAttribute("data-star"));
      btn.addEventListener("mouseenter", () => paintStars(group, currentRating, val));
      btn.addEventListener("mouseleave", () => paintStars(group, currentRating, 0));
      btn.addEventListener("click", () => onSelect(val));
    });
  }

  function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (!el) return;
    el.hidden = false;
    const firstInput = el.querySelector("select, textarea, input, button");
    if (firstInput) firstInput.focus();
  }

  function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.hidden = true;
  }

  /* -------------------- Quiz Engine -------------------- */
  function renderQuiz(containerId, quizKey, questions) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.textContent = "";

    const form = document.createElement("form");
    form.className = "quiz-form";
    form.setAttribute("novalidate", "novalidate");

    const qCards = [];

    questions.forEach((q, idx) => {
      const card = document.createElement("div");
      card.className = "quiz-question";

      const title = document.createElement("p");
      title.className = "quiz-q-title";
      title.textContent = `Q${idx + 1}. ${q.question}`;

      const optsWrap = document.createElement("div");
      optsWrap.className = "quiz-options";

      const optionLabels = {};
      Object.entries(q.answers).forEach(([key, text]) => {
        const lbl = document.createElement("label");
        lbl.className = "quiz-option";

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = `${quizKey}-q-${idx}`;
        radio.value = key;

        const span = document.createElement("span");
        span.textContent = `(${key.toUpperCase()}) ${text}`;

        lbl.append(radio, span);
        optsWrap.appendChild(lbl);
        optionLabels[key] = lbl;
      });

      card.append(title, optsWrap);
      form.appendChild(card);
      qCards.push({ card, optionLabels, q });
    });

    const actions = document.createElement("div");
    actions.className = "quiz-actions";

    const submitBtn = document.createElement("button");
    submitBtn.type = "submit";
    submitBtn.className = "quiz-btn quiz-btn-submit";
    submitBtn.textContent = "Submit Answers";
    submitBtn.disabled = true;

    const retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.className = "quiz-btn quiz-btn-retry";
    retryBtn.textContent = "Retry Quiz";
    retryBtn.hidden = true;

    const scoreBox = document.createElement("div");
    scoreBox.className = "quiz-score-box";
    scoreBox.hidden = true;

    actions.append(submitBtn, retryBtn, scoreBox);
    form.appendChild(actions);

    function countAnswered() {
      let count = 0;
      for (let idx = 0; idx < questions.length; idx += 1) {
        if (form.querySelector(`input[name="${quizKey}-q-${idx}"]:checked`)) {
          count += 1;
        }
      }
      return count;
    }

    function updateSubmitState() {
      submitBtn.disabled = countAnswered() !== questions.length;
    }

    form.addEventListener("change", updateSubmitState);
    updateSubmitState();

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (countAnswered() < questions.length) {
        submitBtn.disabled = true;
        return;
      }

      let score = 0;

      qCards.forEach(({ card, optionLabels, q }, idx) => {
        const selected = form.querySelector(`input[name="${quizKey}-q-${idx}"]:checked`);
        const chosen = selected ? selected.value : null;

        card.classList.remove("is-correct", "is-wrong");
        Object.values(optionLabels).forEach((l) => l.classList.remove("option-right", "option-wrong"));

        form.querySelectorAll(`input[name="${quizKey}-q-${idx}"]`).forEach((inp) => {
          inp.disabled = true;
        });

        const correctKey = q.correctAnswer;
        if (optionLabels[correctKey]) {
          optionLabels[correctKey].classList.add("option-right");
        }

        if (chosen === correctKey) {
          score += 1;
          card.classList.add("is-correct");
        } else {
          card.classList.add("is-wrong");
          if (chosen && optionLabels[chosen]) {
            optionLabels[chosen].classList.add("option-wrong");
          }
        }
      });

      const pct = Math.round((score / questions.length) * 100);
      const summary = `Score: ${score} / ${questions.length} (${pct}%)`;
      scoreBox.textContent = summary;
      scoreBox.hidden = false;
      submitBtn.disabled = true;
      retryBtn.hidden = false;
    });

    retryBtn.addEventListener("click", () => {
      renderQuiz(containerId, quizKey, questions);
    });

    container.appendChild(form);
  }

  function loadQuizzes() {
    renderQuiz("pretestContainer", "pretest", FALLBACK_QUIZZES.pretest.questions);
    renderQuiz("posttestContainer", "posttest", FALLBACK_QUIZZES.posttest.questions);

    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      [
        ["./experiment/pretest.json", "pretestContainer", "pretest"],
        ["./experiment/posttest.json", "posttestContainer", "posttest"],
      ].forEach(([url, containerId, key]) => {
        fetch(url)
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (!data || !Array.isArray(data.questions) || data.questions.length === 0) return;
            const container = document.getElementById(containerId);
            if (!container || container.querySelector("input:checked")) return;
            renderQuiz(containerId, key, data.questions);
          })
          .catch(() => {
            // Already rendered cleanly from FALLBACK_QUIZZES
          });
      });
    }
  }

  /* -------------------- Boot -------------------- */
  function init() {
    // Section navigation
    document.querySelectorAll(".vl-nav-link, .footer-nav-link").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        showSection(link.getAttribute("data-section"));
      });
    });

    document.querySelectorAll(".nav-step-btn[data-goto]").forEach((btn) => {
      btn.addEventListener("click", () => showSection(btn.getAttribute("data-goto")));
    });

    document.getElementById("menuToggle").addEventListener("click", toggleSidebar);
    document.getElementById("sidebarBackdrop").addEventListener("click", closeDrawer);

    // Load saved rating
    const savedRating = Number(safeReadStorage(STORAGE_KEY_RATING, 0));
    if (savedRating >= 1 && savedRating <= 5) {
      setRating(savedRating);
    }

    wireStarGroup("headerStars", (val) => {
      setRating(val);
      showToast(`Thank you for rating this experiment ${val}/5!`);
    });
    wireStarGroup("modalStars", (val) => {
      setRating(val);
    });

    // Modal open/close
    document.getElementById("openRateModal").addEventListener("click", () => {
      document.getElementById("rateModalStatus").textContent = "";
      paintStars(document.getElementById("modalStars"), currentRating);
      openModal("rateModal");
    });

    document.getElementById("openBugModal").addEventListener("click", () => {
      document.getElementById("bugModalStatus").textContent = "";
      openModal("bugModal");
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.getAttribute("data-close-modal")));
    });

    document.querySelectorAll(".vl-modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) backdrop.hidden = true;
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeModal("rateModal");
        closeModal("bugModal");
      }
    });

    // Rate Me submit
    document.getElementById("rateModalForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const rating = currentRating || 5;
      setRating(rating);
      const comment = document.getElementById("rateComment").value.trim();
      const list = safeReadStorage(STORAGE_KEY_FEEDBACK, []);
      list.push({ rating, comment, source: "rate-modal", timestamp: new Date().toISOString() });
      safeWriteStorage(STORAGE_KEY_FEEDBACK, list);
      document.getElementById("rateComment").value = "";
      closeModal("rateModal");
      showToast(`Rating saved locally (${rating}/5). Thank you!`);
    });

    // Report a Bug submit
    document.getElementById("bugModalForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const section = document.getElementById("bugSection").value;
      const type = document.getElementById("bugType").value;
      const desc = document.getElementById("bugDesc").value.trim();
      if (!desc) return;
      const bugs = safeReadStorage(STORAGE_KEY_BUGS, []);
      bugs.push({ section, type, desc, timestamp: new Date().toISOString() });
      safeWriteStorage(STORAGE_KEY_BUGS, bugs);
      document.getElementById("bugDesc").value = "";
      closeModal("bugModal");
      showToast("Bug report recorded locally. Thank you for helping improve this lab!");
    });

    // Feedback page toggle + validation + local persistence
    const openFeedbackBtn = document.getElementById("open-feedback");
    const feedbackContainer = document.getElementById("feedback-container");
    const feedbackForm = document.getElementById("feedback-form");
    const fbSuccess = document.getElementById("fb-success");

    function setFbErr(id, msg) {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = msg || "";
      el.hidden = !msg;
    }

    if (openFeedbackBtn && feedbackContainer) {
      openFeedbackBtn.addEventListener("click", () => {
        feedbackContainer.hidden = false;
        feedbackContainer.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    if (feedbackForm) {
      feedbackForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (fbSuccess) fbSuccess.hidden = true;

        const name = document.getElementById("fb-name").value.trim();
        const email = document.getElementById("fb-email").value.trim();
        const rating = document.getElementById("fb-rating").value;
        const comments = document.getElementById("fb-comments").value.trim();

        let valid = true;

        if (!name) {
          setFbErr("fb-name-err", "Please enter your name.");
          valid = false;
        } else {
          setFbErr("fb-name-err", "");
        }

        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          setFbErr("fb-email-err", "Please enter a valid email address.");
          valid = false;
        } else {
          setFbErr("fb-email-err", "");
        }

        if (!rating) {
          setFbErr("fb-rating-err", "Please select a rating.");
          valid = false;
        } else {
          setFbErr("fb-rating-err", "");
        }

        if (!comments || comments.length < 5) {
          setFbErr("fb-comments-err", "Please enter at least 5 characters.");
          valid = false;
        } else {
          setFbErr("fb-comments-err", "");
        }

        if (!valid) return;

        const list = safeReadStorage(STORAGE_KEY_FEEDBACK, []);
        list.push({
          name,
          email,
          rating,
          comments,
          source: "feedback-tab",
          timestamp: new Date().toLocaleString(),
        });

        try {
          localStorage.setItem(STORAGE_KEY_FEEDBACK, JSON.stringify(list));
        } catch {
          if (fbSuccess) {
            fbSuccess.textContent = "Unable to save feedback in this browser. Please check browser storage settings.";
            fbSuccess.hidden = false;
          }
          return;
        }

        setRating(Number(rating));
        if (fbSuccess) {
          fbSuccess.textContent = `Thank you, ${name}! Your feedback.`;
          fbSuccess.hidden = false;
        }
        feedbackForm.reset();
        showToast("Feedback submitted. Thank you!");
      });
    }

    // Sync simulator iframe height cleanly
    window.addEventListener("message", (event) => {
      if (event.data && event.data.type === "ipc-sim-height") {
        const frame = document.getElementById("simFrame");
        if (frame && Number.isFinite(event.data.height) && event.data.height > 0) {
          frame.style.height = `${Math.max(400, Math.ceil(event.data.height))}px`;
        }
      }
    });

    window.addEventListener("hashchange", () => {
      const hash = window.location.hash.replace("#", "");
      if (VALID_SECTIONS.includes(hash)) showSection(hash, false);
    });

    loadQuizzes();

    const initialHash = window.location.hash.replace("#", "");
    showSection(VALID_SECTIONS.includes(initialHash) ? initialHash : "aim", false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
