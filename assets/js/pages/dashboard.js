import { initAppPage } from "../app.js?v=20261211c";
import { getProblem, getProblemsForTopic } from "../../../data/catalog.js";
import { getProfile, getSolved, getSolvedIds, heatmapCounts, isSolved, streakInfo } from "../../../firebase/firestore.js?v=20261211c";
import { readGitHubAuth, readGitHubQueue, readLastGitHubUpdate } from "../../../github/api.js?v=20261211c";
import { resolveProgressRepoName } from "../../../github/sync.js?v=20261211c";
import { renderHeatmap } from "../heatmap.js";
import {
  getContinueTarget,
  getTrackLessonStates,
  isTopicLocked,
  lessonStepHref,
  premiumHref,
} from "../lesson-flow.js?v=20261211c";
import { modeCountsMarkup } from "../lesson-ui.js";
import { modeMeta } from "../lesson-state.js";
import { activeTrack } from "../track-context.js";
import {
  $,
  escapeHTML,
  formatLongDate,
  formatNumber,
  formatRelative,
  icon,
  plural,
  shiftDateKey,
  timeGreeting,
  todayKey,
  toast,
} from "../utils.js";

const ACTIVE_TRACK = activeTrack();
const { levels: LEVELS, topics: TOPICS, problems: PROBLEMS } = ACTIVE_TRACK;

const boot = await initAppPage({ active: "dashboard" });
if (boot) {
  document.querySelectorAll("[data-icon]").forEach((host) => {
    host.innerHTML = icon(host.dataset.icon || "spark", Number(host.dataset.size || 16));
  });
  initDashboard();
  window.addEventListener("algoverse:synced", (event) => {
    if (event.detail?.changed) initDashboard();
  });
  const refreshGitHubCard = () => renderDashboardGitHub(getProfile());
  window.addEventListener("algoverse:github-changed", refreshGitHubCard);
  window.addEventListener("algoverse:github-auth-lost", refreshGitHubCard);
  window.addEventListener("algoverse:github-updated", refreshGitHubCard);
}

function topicProgress(topic) {
  const problems = getProblemsForTopic(topic.id);
  const solved = problems.filter((problem) => isSolved(problem.id)).length;
  return { problems, solved, total: problems.length, complete: problems.length > 0 && solved === problems.length };
}

function firstUnsolvedTopic() {
  for (const topic of TOPICS) {
    const progress = topicProgress(topic);
    if (!progress.complete) return topic;
  }
  return TOPICS[TOPICS.length - 1] || null;
}

function nextUnsolvedProblem(topic) {
  const problems = topic ? getProblemsForTopic(topic.id) : PROBLEMS;
  return problems.find((problem) => !isSolved(problem.id)) || problems[0] || PROBLEMS[0];
}

function recentSolves() {
  return Object.values(getSolved() || {})
    .slice()
    .sort((a, b) => new Date(b.solvedAt || 0) - new Date(a.solvedAt || 0))
    .slice(0, 6);
}

function initDashboard() {
  const profile = getProfile();
  const solvedIds = getSolvedIds();
  const solvedCount = PROBLEMS.filter((problem) => solvedIds.includes(problem.id)).length;
  const heatmap = heatmapCounts();
  const streak = streakInfo();
  const today = todayKey();

  $("#dash-date").textContent = formatLongDate(new Date());
  $("#dash-name").textContent = profile?.displayName || "learner";
  $("#dash-greeting").textContent = timeGreeting();
  if (boot.demo) $("#dash-demo-chip").hidden = false;

  const solvedByDifficulty = { easy: 0, medium: 0, hard: 0 };
  PROBLEMS.forEach((problem) => {
    if (!isSolved(problem.id)) return;
    const difficulty = String(problem.difficulty || "easy").toLowerCase();
    if (difficulty in solvedByDifficulty) solvedByDifficulty[difficulty] += 1;
  });

  const completedLevels = TOPICS.filter((topic) => topicProgress(topic).complete).length;
  const roadmapPercent = Math.round((solvedCount / Math.max(1, PROBLEMS.length)) * 100);
  const nextTopic = firstUnsolvedTopic();
  const nextLevel = nextTopic?.level || LEVELS.length;
  const currentLevel = LEVELS.find((level) => level.id === nextLevel) || LEVELS[0];
  const continueTarget = getContinueTarget(ACTIVE_TRACK);

  renderContinueHero(continueTarget);

  $("#stat-streak").textContent = streak.current;
  $("#stat-streak-unit").textContent = plural(streak.current, "day");
  $("#stat-streak-caption").textContent =
    streak.current === 0 ? "Start with level one today" : streak.current >= 7 ? "A full week of consistency" : "Keep the chain unbroken";

  $("#stat-solved").textContent = solvedCount;
  $("#stat-solved-total").textContent = `/ ${PROBLEMS.length}`;
  $("#stat-solved-sub").innerHTML = solvedCount
    ? `${icon("target", 11)} ${escapeHTML(`${Math.max(0, PROBLEMS.length - solvedCount)} left in the roadmap`)}`
    : `${icon("target", 11)} Your first solve is waiting`;
  $("#stat-diff-row").innerHTML = ["easy", "medium", "hard"]
    .map((difficulty) => `<i class="${difficulty}" style="opacity:${solvedByDifficulty[difficulty] ? 1 : 0.28}" title="${difficulty}: ${solvedByDifficulty[difficulty]}"></i>`)
    .join("");
  $("#stat-diff-label").textContent = `Easy ${solvedByDifficulty.easy} · Medium ${solvedByDifficulty.medium} · Hard ${solvedByDifficulty.hard}`;

  $("#stat-roadmap").textContent = roadmapPercent;
  $("#stat-roadmap-sub").textContent = `Level ${currentLevel.id} of ${LEVELS.length} · ${currentLevel.name}`;
  $("#stat-roadmap-row").innerHTML = TOPICS.map(
    (topic) =>
      `<i class="${topic.level <= nextLevel ? "easy" : "empty"}" style="opacity:${topicProgress(topic).complete ? 1 : topic.level < nextLevel ? 0.45 : 0.2}" title="${escapeHTML(topic.title)}"></i>`
  ).join("");
  $("#stat-roadmap-label").textContent = `${LEVELS.length} levels · ${PROBLEMS.length} challenges`;

  const weekKeys = Array.from({ length: 7 }, (_, index) => shiftDateKey(today, index - 6));
  const weekActions = weekKeys.reduce((sum, key) => sum + (Number(heatmap[key]) || 0), 0);
  const activeDays = weekKeys.filter((key) => Number(heatmap[key]) > 0).length;
  const maxDay = Math.max(1, ...weekKeys.map((key) => Number(heatmap[key]) || 0));
  $("#stat-week-actions").textContent = weekActions;
  $("#stat-week-sub").textContent = activeDays ? `${activeDays} active ${activeDays === 1 ? "day" : "days"} this week` : "No activity yet this week";
  $("#stat-week-mini").innerHTML = weekKeys
    .map((key) => `<i class="${key === today ? "today" : ""}" style="height:${Math.max(12, Math.round(((Number(heatmap[key]) || 0) / maxDay) * 100))}%"></i>`)
    .join("");
  $("#stat-week-bars").innerHTML = weekKeys
    .map((key) => `<i class="${key === today ? "today" : ""}" style="height:${Math.max(10, Math.round(((Number(heatmap[key]) || 0) / maxDay) * 100))}%"></i>`)
    .join("");

  $("#dash-roadmap-ring").style.setProperty("--progress", roadmapPercent);
  $("#dash-roadmap-percent").textContent = `${roadmapPercent}%`;
  $("#dash-roadmap-steps").innerHTML = TOPICS.map(
    (topic) => `<i class="${topicProgress(topic).complete ? "done" : ""}" title="${escapeHTML(topic.title)}"></i>`
  ).join("");
  $("#dash-roadmap-count").textContent = `${completedLevels} of ${LEVELS.length} levels complete`;
  $("#dash-roadmap-challenges").textContent = `${solvedCount} of ${PROBLEMS.length} challenges solved`;

  const nextBlock = $("#dash-roadmap-next");
  if (nextTopic) {
    const nextProblem = nextUnsolvedProblem(nextTopic);
    nextBlock.hidden = false;
    $("#dash-next-num").textContent = String(nextTopic.level).padStart(2, "0");
    $("#dash-next-title").textContent = nextTopic.title;
    $("#dash-next-caption").textContent = nextProblem
      ? `Next challenge: ${nextProblem.title}`
      : "Explore the topic one more time";
    $("#dash-next-link").href = nextProblem ? `practice.html?problem=${encodeURIComponent(nextProblem.id)}` : `topic.html?topic=${encodeURIComponent(nextTopic.id)}`;
    $("#dash-next-link").textContent = nextProblem ? "Practice" : "Review";
  } else {
    nextBlock.hidden = true;
  }

  renderHeatmap($("#dashboard-heatmap"), {
    heatmap,
    defaultRange: "weekly",
    tabs: true,
    onSelect: (key, count) => toast(`${key}: ${plural(count, "action")}`, count ? "success" : "info", 2200),
  });

  renderTimeline();
  renderPlan({ heatmap, continueTarget, solvedCount });
  renderStreak({ streak, heatmap, weekKeys });
  renderGoal({ solvedCount, nextTopic });
  renderDashboardGitHub(profile);
}

function renderDashboardGitHub(profile = getProfile()) {
  const host = $("#dash-github-card");
  if (!host) return;
  const resolved = profile || {};
  const auth = readGitHubAuth();
  const meta = resolved.github || {};
  const login = auth?.login || meta.login || "";
  const hasToken = Boolean(auth?.token);
  const authLost = Boolean(meta.login && !hasToken);
  const queue = readGitHubQueue({ uid: resolved.uid || "" });
  const lastUpdate = readLastGitHubUpdate({ uid: resolved.uid || "", profile: resolved });
  const trackRepo = resolveProgressRepoName(resolved, ACTIVE_TRACK);
  const profileRepo = meta.profileRepo ? `${login}/${meta.profileRepo}` : "";
  const repoHref =
    meta.pagesUrl ||
    (login && (meta.profileRepo || trackRepo)
      ? `https://github.com/${encodeURIComponent(login)}/${encodeURIComponent(meta.profileRepo || trackRepo)}`
      : "");

  let chipClass = "";
  let chipText = "Not connected";
  if (authLost) {
    chipClass = "chip-danger";
    chipText = "Reconnect needed";
  } else if (queue.length) {
    chipClass = "chip-gold";
    chipText = `${queue.length} queued`;
  } else if (hasToken && login) {
    chipClass = "chip-mint";
    chipText = `@${login}`;
  }

  let updateHtml = "";
  if (lastUpdate && lastUpdate.title) {
    const toneClass =
      lastUpdate.status === "queued"
        ? "is-queued"
        : lastUpdate.status === "error"
        ? "is-error"
        : "is-ok";
    const when = lastUpdate.at ? formatRelative(lastUpdate.at) : "";
    updateHtml = `
      <div class="dash-gh-update ${toneClass}">
        <div class="dash-gh-update-head">
          <span>Last GitHub update</span>
          ${when ? `<time>${escapeHTML(when)}</time>` : ""}
        </div>
        <strong>${escapeHTML(lastUpdate.title)}</strong>
        ${
          lastUpdate.repo
            ? `<small>${escapeHTML(lastUpdate.repo)}${lastUpdate.path ? ` · ${escapeHTML(lastUpdate.path)}` : ""}</small>`
            : ""
        }
        ${
          lastUpdate.url
            ? `<a class="dash-gh-commit-link" href="${escapeHTML(lastUpdate.url)}" target="_blank" rel="noopener">View update ${icon("external", 11)}</a>`
            : ""
        }
      </div>`;
  } else if (meta.lastSyncedAt) {
    updateHtml = `
      <div class="dash-gh-update is-ok">
        <div class="dash-gh-update-head">
          <span>Last GitHub update</span>
          <time>${escapeHTML(formatRelative(meta.lastSyncedAt))}</time>
        </div>
        <strong>Profile README &amp; animated heatmap updated</strong>
        ${profileRepo ? `<small>${escapeHTML(profileRepo)}</small>` : ""}
      </div>`;
  } else {
    updateHtml = `
      <p class="dash-gh-empty">${
        authLost
          ? `Session expired for @${escapeHTML(meta.login)}. Reconnect on the GitHub page to resume pushes.`
          : hasToken && login
          ? `Connected as @${escapeHTML(login)} · No pushes yet for ${escapeHTML(trackRepo)}.`
          : `Push solved ${escapeHTML(ACTIVE_TRACK.title)} code to ${escapeHTML(trackRepo)} and publish your animated heatmap README.`
      }</p>`;
  }

  host.innerHTML = `
    <div class="side-confirm-top">
      <span class="side-confirm-icon">${icon("github", 16)}</span>
      <span class="chip ${chipClass}">${escapeHTML(chipText)}</span>
    </div>
    <span class="side-confirm-label">GitHub &amp; portfolio</span>
    <strong>${authLost ? "Reconnect GitHub" : hasToken ? "GitHub sync" : "Configure GitHub"}</strong>
    ${updateHtml}
    <div class="dash-gh-actions">
      <a class="btn ${hasToken ? "btn-soft" : "btn-primary"} btn-sm" href="github.html">
        ${icon(authLost ? "refresh" : "github", 13)} ${authLost ? "Reconnect GitHub" : hasToken ? "Manage GitHub" : "Configure GitHub"}
      </a>
      ${
        repoHref && hasToken
          ? `<a class="btn btn-ghost btn-sm" href="${escapeHTML(repoHref)}" target="_blank" rel="noopener" aria-label="Open on GitHub">${icon("external", 13)}</a>`
          : ""
      }
    </div>`;
}

function renderContinueHero(target) {
  const title = $("#dash-hero-title");
  const eyebrow = $("#dash-hero-eyebrow");
  const meta = $("#dash-hero-meta");
  const modes = $("#dash-hero-modes");
  const time = $("#dash-hero-minutes");
  const link = $("#dash-hero-link");
  const note = $("#dash-hero-note");
  if (!target || !target.topic) {
    eyebrow.textContent = "Track complete";
    title.textContent = "You finished every lesson in this track.";
    meta.textContent = "Switch tracks or revisit a favourite topic.";
    modes.innerHTML = "";
    time.textContent = "— min";
    link.textContent = "Browse tracks";
    link.href = "tracks.html";
    note.textContent = "";
    return;
  }
  const step = target.step;
  const mode = modeMeta(step?.mode);
  const minutes = step?.minutes || target.topic.minutes || 10;
  eyebrow.textContent = target.locked ? "Next module is premium" : "Continue";
  title.textContent = target.locked ? target.topic.title : step?.title || target.topic.title;
  meta.textContent = `${target.topic.title} · ${mode.label} · ${minutes} min`;
  modes.innerHTML = modeCountsMarkup(target.state, { compact: true });
  time.textContent = `${minutes} min`;
  link.textContent = target.locked
    ? "Unlock module"
    : step?.mode === "practice"
      ? "Start problem"
      : "Continue";
  link.href = target.href;
  note.textContent = target.state.complete
    ? "This lesson is complete. Continue to the next one."
    : `${target.state.completedSteps} of ${target.state.totalSteps} lesson steps complete`;
}

function renderTimeline() {
  const host = $("#dashboard-timeline");
  const records = recentSolves();
  const firstProblem = PROBLEMS[0];
  if (!records.length) {
    host.innerHTML = `
      <div class="empty-state">
        ${icon("spark", 26)}
        <strong>No wins logged yet</strong>
        <p>Solve your first problem and it will appear here with a timestamp. The first one is always the hardest.</p>
        <a class="btn btn-primary btn-sm" href="${firstProblem ? `practice.html?problem=${encodeURIComponent(firstProblem.id)}` : "roadmap.html"}">Start problem one ${icon("arrow-right", 14)}</a>
      </div>`;
    return;
  }
  host.innerHTML = records
    .map((record) => {
      const problem = getProblem(record.problemId);
      const title = record.title || problem?.title || record.problemId;
      const link = problem ? `practice.html?problem=${encodeURIComponent(problem.id)}` : "progress.html";
      return `
        <a class="timeline-item" href="${link}">
          <span class="timeline-dot ${record.hintsUsed > 0 ? "accent" : "mint"}">${icon(record.hintsUsed > 0 ? "lightbulb" : "check", 12)}</span>
          <span class="timeline-copy">
            <strong>${escapeHTML(title)}</strong>
            <span>${escapeHTML(record.topicTitle || problem?.topicTitle || "Practice")} · ${escapeHTML(String(record.difficulty || "easy"))}</span>
          </span>
          <span class="timeline-time">${escapeHTML(formatRelative(record.solvedAt || Date.now()))}</span>
        </a>`;
    })
    .join("");
}

function renderPlan({ heatmap, continueTarget, solvedCount }) {
  const today = todayKey();
  const solvedToday = Number(heatmap[today]) > 0;
  const rows = getTrackLessonStates(ACTIVE_TRACK);
  const stepFor = (row, mode) => row?.state.steps.find((step) => step.mode === mode) || null;

  let watchRow = rows.find((row) => {
    const step = stepFor(row, "watch");
    return step && !step.done;
  }) || rows.find((row) => stepFor(row, "watch")) || rows[0];

  let practiceRow = rows.find((row) => {
    const step = stepFor(row, "practice");
    return step && !step.done;
  }) || rows.find((row) => stepFor(row, "practice")) || rows[0];

  const planHref = (row, step) => {
    if (!row?.topic || !step) return "roadmap.html";
    return isTopicLocked(ACTIVE_TRACK, row.topic, { state: row.state }) ? premiumHref(row.topic) : lessonStepHref(row.topic, step);
  };

  const watchStep = stepFor(watchRow, "watch");
  const practiceStep = stepFor(practiceRow, "practice");
  const items = [
    {
      done: Boolean(continueTarget?.step?.done),
      title: continueTarget?.step ? continueTarget.step.title : "Pick your next lesson",
      note: continueTarget?.step ? `${continueTarget.topic.title} · ${continueTarget.step.label}` : "Open the tracks page and choose a path.",
      href: continueTarget?.href || "tracks.html",
    },
    {
      done: Boolean(watchStep?.done),
      title: watchStep ? `${watchRow.topic.title}: ${watchStep.title}` : "Watch a short lesson",
      note: watchStep ? "One motion clip, then two quick checks." : "Open any topic to start watching.",
      href: planHref(watchRow, watchStep),
    },
    {
      done: Boolean(practiceStep?.done),
      title: practiceStep ? `${practiceRow.topic.title}: ${practiceStep.title}` : "Open a practice problem",
      note: practiceStep ? "Pass every test to finish the step." : "Choose a problem from the practice page.",
      href: planHref(practiceRow, practiceStep),
    },
  ];
  $("#plan-date").textContent = solvedCount ? `${solvedCount} total solves · stay curious` : "A calm 20 minutes";
  $("#dashboard-plan").innerHTML = items
    .map(
      (item) => `
        <a class="plan-item ${item.done ? "is-done" : ""}" href="${item.href}">
          <span class="plan-check">${icon("check", 11)}</span>
          <span>${escapeHTML(item.title)}<small>${escapeHTML(item.note)}</small></span>
        </a>`
    )
    .join("");
  const done = items.filter((item) => item.done).length;
  $("#plan-count").textContent = `${done}/3`;
  $("#plan-progress").style.width = `${Math.round((done / 3) * 100)}%`;
  $("#plan-caption").textContent = done === 3 ? "Plan complete" : done ? `${3 - done} step${3 - done === 1 ? "" : "s"} left` : "Let’s begin";
}

function renderStreak({ streak, heatmap, weekKeys }) {
  $("#dash-streak-days").textContent = streak.current;
  $("#dash-streak-plural").textContent = streak.current === 1 ? "" : "s";
  $("#dash-streak-week").innerHTML = weekKeys
    .map((key) => {
      const date = new Date(`${key}T12:00:00`);
      const label = date.toLocaleDateString("en-US", { weekday: "narrow" });
      const done = Number(heatmap[key]) > 0;
      const classes = [done ? "done" : "", key === todayKey() ? "today" : ""].filter(Boolean).join(" ");
      return `<span>${escapeHTML(label)}<i class="${classes}" title="${escapeHTML(key)}">${done ? icon("check", 10) : ""}</i></span>`;
    })
    .join("");
  $("#dash-streak-note").textContent = streak.current
    ? `Your longest streak is ${plural(streak.longest, "day")}.`
    : "Your longest streak is 0 days. Today can change that.";
}

function renderGoal({ solvedCount, nextTopic }) {
  const milestones = [1, 3, 5, 10, 20, 36];
  const target = milestones.find((value) => value > solvedCount) || PROBLEMS.length;
  const percent = Math.min(100, Math.round((solvedCount / Math.max(1, target)) * 100));
  const nextProblem = nextUnsolvedProblem(nextTopic);
  $("#goal-title").textContent = solvedCount === 0 ? "The first win" : "Next milestone";
  $("#goal-copy").textContent =
    solvedCount === 0
      ? "Solve your first problem to put a mark on the board. Everything after is momentum."
      : `Reach ${target} solved problems to keep the roadmap moving.`;
  $("#goal-progress").style.width = `${percent}%`;
  $("#goal-count").textContent = `${solvedCount} / ${target} solved`;
  $("#goal-link").href = nextProblem ? `practice.html?problem=${encodeURIComponent(nextProblem.id)}` : "progress.html";
  $("#goal-link").innerHTML = `${solvedCount === 0 ? "Start now" : "Practice"} ${icon("chevron-right", 11)}`;
}
