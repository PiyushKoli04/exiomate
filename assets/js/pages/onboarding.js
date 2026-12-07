import { initAppPage } from "../app.js";
import { getTrack } from "../../../data/catalog.js";
import { saveProfile } from "../../../firebase/firestore.js";
import { setSelectedTrackId } from "../track-context.js";
import { $, $$, escapeHTML, getParam, icon, toast } from "../utils.js";

const GOALS = [
  { id: "interviews", label: "Crack coding interviews", note: "DSA patterns, complexity and timed practice.", tracks: ["dsa"], icon: "target" },
  { id: "python", label: "Learn Python", note: "From first variables to a small project.", tracks: ["python"], icon: "code" },
  { id: "data", label: "Become a data analyst or scientist", note: "NumPy, pandas, cleaning and analysis.", tracks: ["datascience"], icon: "chart" },
  { id: "security", label: "Break into cybersecurity", note: "Defensive labs, hashing and log analysis.", tracks: ["cybersecurity"], icon: "shield" },
  { id: "java", label: "Learn Java for backend", note: "Syntax, OOP, collections and a project.", tracks: ["java"], icon: "stack" },
  { id: "sql", label: "Learn SQL and databases", note: "Queries, joins, indexes and schema design.", tracks: ["sql"], icon: "grid" },
  { id: "web", label: "Build websites", note: "HTML, CSS and JavaScript in a sandbox.", tracks: ["web"], icon: "globe" },
  { id: "ai", label: "Understand AI and ML", note: "Vectors, regression and gradient descent.", tracks: ["aiml"], icon: "brain" },
];

const LEVELS = [
  { id: "beginner", label: "Beginner", note: "Start at module one and build the basics." },
  { id: "some", label: "Some experience", note: "You have written a little code before." },
  { id: "confident", label: "Confident", note: "Take a 5-question placement check per track." },
];

const MINUTES = [
  { id: 15, label: "15 min", note: "A small daily habit" },
  { id: 30, label: "30 min", note: "Steady progress" },
  { id: 60, label: "60 min", note: "Deep practice" },
];

const STEP_ORDER = ["goal", "level", "time", "github"];

const boot = await initAppPage({ active: "tracks", skipOnboarding: true });
if (boot) {
  document.querySelectorAll("[data-icon]").forEach((host) => {
    host.innerHTML = icon(host.dataset.icon || "spark", Number(host.dataset.size || 16));
  });
  initOnboarding(boot);
}

function initOnboarding(boot) {
  const profile = boot.profile || {};
  if (profile.onboarding?.done) {
    window.location.replace(safeNext(getParam("next")) || "dashboard.html");
    return;
  }

  const selectedGoals = new Set(profile.onboarding?.goals || []);
  let level = profile.onboarding?.level || "";
  let dailyMinutes = Number(profile.onboarding?.dailyMinutes) || 0;
  let stepIndex = 0;
  let quiz = null;
  let saving = false;
  const placement = { ...(profile.onboarding?.placement || {}) };

  renderGoals();
  renderLevels();
  renderTimes();
  paintStep();

  function availableTracksFor(goal) {
    return goal.tracks.filter((trackId) => Boolean(getTrack(trackId)));
  }

  function selectedTrackIds() {
    const ordered = [];
    for (const goal of GOALS) {
      if (!selectedGoals.has(goal.id)) continue;
      for (const trackId of availableTracksFor(goal)) {
        if (!ordered.includes(trackId)) ordered.push(trackId);
      }
    }
    return ordered;
  }

  function renderGoals() {
    $("#onboarding-goals").innerHTML = GOALS.map((goal) => {
      const available = availableTracksFor(goal).length > 0;
      const active = selectedGoals.has(goal.id);
      return `<button class="goal-card${active ? " is-selected" : ""}${available ? "" : " is-soon"}" type="button"
        data-goal-id="${goal.id}" aria-pressed="${active}" ${available ? "" : "disabled"}>
        <span class="goal-card-icon">${icon(goal.icon, 20)}</span>
        <span class="goal-card-copy"><strong>${escapeHTML(goal.label)}</strong><small>${escapeHTML(goal.note)}</small></span>
        <span class="goal-card-check">${active ? icon("check", 13) : available ? icon("plus", 13) : "Soon"}</span>
      </button>`;
    }).join("");
    $$("#onboarding-goals [data-goal-id]").forEach((button) => {
      button.addEventListener("click", () => {
        const id = button.dataset.goalId;
        if (selectedGoals.has(id)) selectedGoals.delete(id);
        else {
          if (selectedGoals.size >= 3) {
            toast("Choose up to three goals. Remove one to add another.", "info", 3000);
            return;
          }
          selectedGoals.add(id);
        }
        renderGoals();
        updateButtons();
      });
    });
  }

  function renderLevels() {
    $("#onboarding-levels").innerHTML = LEVELS.map((item) => {
      const active = level === item.id;
      return `<button class="choice-card${active ? " is-selected" : ""}" type="button" role="radio" aria-checked="${active}" data-level-id="${item.id}">
        <span class="choice-card-dot">${active ? icon("check", 11) : ""}</span>
        <strong>${escapeHTML(item.label)}</strong>
        <span>${escapeHTML(item.note)}</span>
      </button>`;
    }).join("");
    $$("#onboarding-levels [data-level-id]").forEach((button) => {
      button.addEventListener("click", () => {
        level = button.dataset.levelId;
        quiz = null;
        $("#onboarding-placement").hidden = true;
        $("#onboarding-placement").innerHTML = "";
        renderLevels();
        updateButtons();
      });
    });
  }

  function renderTimes() {
    $("#onboarding-times").innerHTML = MINUTES.map((item) => {
      const active = dailyMinutes === item.id;
      return `<button class="choice-card is-compact${active ? " is-selected" : ""}" type="button" role="radio" aria-checked="${active}" data-minutes="${item.id}">
        <span class="choice-card-dot">${active ? icon("check", 11) : ""}</span>
        <strong>${escapeHTML(item.label)}</strong>
        <span>${escapeHTML(item.note)}</span>
      </button>`;
    }).join("");
    $$("#onboarding-times [data-minutes]").forEach((button) => {
      button.addEventListener("click", () => {
        dailyMinutes = Number(button.dataset.minutes);
        renderTimes();
        updateButtons();
      });
    });
  }

  function paintStep() {
    const current = STEP_ORDER[stepIndex];
    $$("[data-onboarding-step]").forEach((section) => {
      section.hidden = section.dataset.onboardingStep !== current;
    });
    const percent = Math.round(((stepIndex + (quiz && !quiz.done ? 0.45 : 1)) / STEP_ORDER.length) * 100);
    $("#onboarding-progress-fill").style.width = `${Math.min(100, percent)}%`;
    $("#onboarding-progress-label").textContent = `${current === "goal" ? "Goal" : current === "level" ? "Level" : current === "time" ? "Time" : "GitHub"} · ${stepIndex + 1} of ${STEP_ORDER.length}`;
    $("#onboarding-step-status").textContent = quiz ? "Placement check" : `Step ${stepIndex + 1} of ${STEP_ORDER.length}`;
    $("#onboarding-back").disabled = stepIndex === 0 && !quiz;
    updateButtons();
  }

  function updateButtons() {
    const current = STEP_ORDER[stepIndex];
    const button = $("#onboarding-continue");
    let enabled = true;
    let label = "Continue";
    if (current === "goal") enabled = selectedGoals.size > 0;
    if (current === "level") {
      enabled = Boolean(level);
      if (level === "confident" && selectedTrackIds().length > 0) label = quiz ? "Next question" : "Start placement";
      if (quiz) enabled = true;
    }
    if (current === "time") enabled = dailyMinutes > 0;
    if (current === "github") label = "Finish setup";
    if (quiz && !quiz.done) label = "Next question";
    if (quiz?.done) label = "Continue";
    button.disabled = saving || !enabled;
    button.textContent = saving ? "Saving…" : label;
    $("#onboarding-back").disabled = saving || (stepIndex === 0 && !quiz);
    $("#onboarding-skip").disabled = saving;
  }

  function startQuiz() {
    const trackIds = selectedTrackIds();
    if (!trackIds.length) return;
    quiz = {
      trackIndex: 0,
      questionIndex: 0,
      answers: {},
      scores: {},
      tracks: trackIds,
    };
    $("#onboarding-placement").hidden = false;
    renderQuiz();
    paintStep();
  }

  function currentQuizTrack() {
    return quiz ? getTrack(quiz.tracks[quiz.trackIndex]) : null;
  }

  function currentQuestion() {
    const track = currentQuizTrack();
    return track?.placementQuestions?.[quiz?.questionIndex] || null;
  }

  function renderQuiz() {
    const track = currentQuizTrack();
    const question = currentQuestion();
    const host = $("#onboarding-placement");
    if (!track || !question) {
      finishQuiz();
      return;
    }
    const answered = quiz.answers[`${track.id}:${quiz.questionIndex}`];
    host.hidden = false;
    host.innerHTML = `
      <div class="placement-head">
        <span class="chip">${escapeHTML(track.title)}</span>
        <strong>Question ${quiz.questionIndex + 1} of ${track.placementQuestions.length}</strong>
      </div>
      <p class="placement-question">${escapeHTML(question.question)}</p>
      <div class="placement-options">
        ${question.options.map((option, index) => {
          const isAnswered = answered !== undefined;
          const correct = index === question.answer;
          const selected = answered === index;
          const classes = ["placement-option", isAnswered && correct ? "is-correct" : "", isAnswered && selected && !correct ? "is-wrong" : "", selected ? "is-selected" : ""].filter(Boolean).join(" ");
          return `<button class="${classes}" type="button" data-option-index="${index}" ${isAnswered ? "disabled" : ""}>
            <span>${String.fromCharCode(65 + index)}</span>${escapeHTML(option)}${isAnswered && correct ? icon("check", 14) : ""}
          </button>`;
        }).join("")}
      </div>
      <p class="placement-note" id="placement-note">${answered !== undefined ? (answered === question.answer ? "Correct." : `Not quite — the answer is ${String.fromCharCode(65 + question.answer)}.`) : "Pick the answer that feels right. You can still start from module one."}</p>`;
    $$("#onboarding-placement [data-option-index]").forEach((button) => {
      button.addEventListener("click", () => {
        quiz.answers[`${track.id}:${quiz.questionIndex}`] = Number(button.dataset.optionIndex);
        renderQuiz();
        updateButtons();
      });
    });
  }

  function advanceQuiz() {
    const track = currentQuizTrack();
    if (!track) {
      finishQuiz();
      return;
    }
    if (quiz.answers[`${track.id}:${quiz.questionIndex}`] === undefined) {
      toast("Choose an answer before moving on.", "info", 2200);
      return;
    }
    if (quiz.questionIndex < (track.placementQuestions?.length || 0) - 1) {
      quiz.questionIndex += 1;
      renderQuiz();
      updateButtons();
      return;
    }
    const total = track.placementQuestions.length;
    let score = 0;
    for (let index = 0; index < total; index += 1) {
      if (quiz.answers[`${track.id}:${index}`] === track.placementQuestions[index].answer) score += 1;
    }
    quiz.scores[track.id] = score;
    placement[track.id] = { score, total, startLevel: score >= 4 ? 3 : 1 };
    if (quiz.trackIndex < quiz.tracks.length - 1) {
      quiz.trackIndex += 1;
      quiz.questionIndex = 0;
      renderQuiz();
      updateButtons();
      return;
    }
    finishQuiz();
  }

  function finishQuiz() {
    const summary = quiz?.tracks?.map((trackId) => {
      const track = getTrack(trackId);
      const result = placement[trackId];
      return result && track
        ? `<li><strong>${escapeHTML(track.title)}</strong><span>${result.score} / ${result.total} · start at module ${result.startLevel}</span></li>`
        : "";
    }).join("") || "";
    $("#onboarding-placement").innerHTML = `
      <div class="placement-done">
        <span class="placement-done-icon">${icon("check-circle", 22)}</span>
        <div><strong>Placement saved.</strong><p>You can still open any earlier module whenever you want.</p></div>
        <ul>${summary}</ul>
      </div>`;
    quiz = { done: true, tracks: quiz?.tracks || [], scores: quiz?.scores || {} };
    $("#onboarding-continue").textContent = "Continue";
    updateButtons();
  }

  function quizDone() {
    return Boolean(quiz?.done);
  }

  function safeNext(value) {
    if (!value) return "";
    if (/^[a-z0-9-]+\.html(\?[^#\s]*)?$/i.test(value)) return value;
    return "";
  }

  async function finish() {
    if (saving) return;
    saving = true;
    updateButtons();
    const tracks = selectedTrackIds();
    const finalTracks = tracks.length ? tracks : ["dsa"];
    const activeTrackId = finalTracks[0];
    try {
      await saveProfile({
        onboarding: {
          done: true,
          goals: [...selectedGoals],
          tracks: finalTracks,
          activeTrack: activeTrackId,
          level: level || "beginner",
          dailyMinutes: dailyMinutes || 30,
          placement,
          completedAt: new Date().toISOString(),
        },
      });
      setSelectedTrackId(activeTrackId);
      window.location.href = safeNext(getParam("next")) || "tracks.html";
    } catch (error) {
      saving = false;
      updateButtons();
      toast(error?.message || "Could not save your setup yet. Try again.", "error");
    }
  }

  $("#onboarding-continue").addEventListener("click", () => {
    const current = STEP_ORDER[stepIndex];
    if (current === "level" && level === "confident" && !quizDone()) {
      if (!quiz) startQuiz();
      else advanceQuiz();
      return;
    }
    if (stepIndex >= STEP_ORDER.length - 1) {
      finish();
      return;
    }
    stepIndex += 1;
    paintStep();
  });

  $("#onboarding-back").addEventListener("click", () => {
    if (quiz && !quizDone()) {
      if (quiz.questionIndex > 0) {
        quiz.questionIndex -= 1;
        renderQuiz();
        updateButtons();
        return;
      }
      if (quiz.trackIndex > 0) {
        quiz.trackIndex -= 1;
        quiz.questionIndex = Math.max(0, (getTrack(quiz.tracks[quiz.trackIndex])?.placementQuestions?.length || 1) - 1);
        renderQuiz();
        updateButtons();
        return;
      }
      quiz = null;
      $("#onboarding-placement").hidden = true;
      $("#onboarding-placement").innerHTML = "";
      paintStep();
      return;
    }
    if (stepIndex > 0) {
      stepIndex -= 1;
      quiz = null;
      paintStep();
    }
  });

  $("#onboarding-skip").addEventListener("click", () => {
    if (stepIndex >= STEP_ORDER.length - 1) {
      finish();
      return;
    }
    if (STEP_ORDER[stepIndex] === "level") {
      quiz = null;
      level = "beginner";
      renderLevels();
    }
    stepIndex += 1;
    paintStep();
  });

  $("#onboarding-github-connect").addEventListener("click", () => {
    $("#onboarding-github-note").textContent = "GitHub connection arrives with the integration phase. You can skip now and connect from Settings later.";
    toast("GitHub connection is coming in the integration phase.", "info", 3200);
  });
}
