import { getArenaProblems, getTrack, getTrackProblemCatalog, getTracks } from "../../data/catalog.js";
import { getAttempts, getProfile, getSolved, isSolvedRecord, streakInfo } from "../../firebase/firestore.js?v=20261213a";
import { escapeHTML, icon } from "./utils.js";

function normalizeDifficulty(value) {
  const clean = String(value || "easy").toLowerCase();
  return clean === "medium" || clean === "hard" ? clean : "easy";
}

function orderedTracks() {
  const order = { python: 0, dsa: 1, cybersecurity: 2 };
  return getTracks().slice().sort((a, b) => (order[a.id] ?? 9) - (order[b.id] ?? 9));
}

function trackBadgeLabel(track) {
  if (!track) return "Python";
  if (track.id === "dsa") return "DSA · Python";
  if (track.id === "cybersecurity") return "Security · Python";
  return "Python · Core";
}

export function getProblemCategory(problem) {
  return problem?.category || problem?.topicTitle || "General";
}

export function problemArenaHref(problem, { fromPage = "practice" } = {}) {
  if (!problem) return "practice.html";
  const track = problem.track || "python";
  const params = new URLSearchParams({
    problem: problem.id,
    mode: "arena",
    track,
    from: fromPage,
  });
  return `practice.html?${params.toString()}`;
}

export function computeProblemStats(problems = [], attemptsMap = {}) {
  const stats = {
    total: problems.length,
    solved: 0,
    attempted: 0,
    arenaTotal: 0,
    arenaSolved: 0,
    syllabusTotal: 0,
    syllabusSolved: 0,
    easy: { total: 0, solved: 0 },
    medium: { total: 0, solved: 0 },
    hard: { total: 0, solved: 0 },
    percent: 0,
  };

  for (const problem of problems) {
    const diff = normalizeDifficulty(problem.difficulty);
    stats[diff].total += 1;
    if (problem.isArena) stats.arenaTotal += 1;
    else stats.syllabusTotal += 1;

    const record = attemptsMap?.[problem.id];
    if (isSolvedRecord(record)) {
      stats.solved += 1;
      stats[diff].solved += 1;
      if (problem.isArena) stats.arenaSolved += 1;
      else stats.syllabusSolved += 1;
    } else if (record?.status === "attempted") {
      stats.attempted += 1;
    }
  }

  stats.percent = stats.total ? Math.round((stats.solved / stats.total) * 100) : 0;
  return stats;
}

export function computeGlobalSolvedSummary(attemptsMap = {}) {
  const allArena = getArenaProblems();
  const allCombined = getTracks().flatMap((track) => getTrackProblemCatalog(track.id, { includeSyllabus: true }));
  const arenaStats = computeProblemStats(allArena, attemptsMap);
  const overallStats = computeProblemStats(allCombined, attemptsMap);
  const solvedCount = Object.values(attemptsMap || {}).filter(isSolvedRecord).length;
  return {
    arena: arenaStats,
    overall: overallStats,
    totalUniqueSolved: Math.max(solvedCount, overallStats.solved),
    streak: streakInfo(),
    profileTotalSolved: Number(getProfile()?.totalSolved) || 0,
  };
}

function getScopedCatalog({ trackId = "", scope = "arena" } = {}) {
  const tracks = trackId ? [getTrack(trackId)].filter(Boolean) : orderedTracks();
  const combined = [];
  const seen = new Set();

  for (const track of tracks) {
    const list = getTrackProblemCatalog(track.id, { includeSyllabus: true });
    for (let idx = 0; idx < list.length; idx += 1) {
      const item = list[idx];
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      if (scope === "arena" && !item.isArena) continue;
      if (scope === "syllabus" && item.isArena) continue;
      combined.push(item);
    }
  }

  return combined.map((item, idx) => ({
    ...item,
    displayIndex: item.number || idx + 1,
    displayCategory: getProblemCategory(item),
    displayTrackTitle: getTrack(item.track)?.title || item.track || "Python",
    displayTrackColor: getTrack(item.track)?.color || "#e8591c",
  }));
}

function problemStatusOf(problemId, attemptsMap) {
  const rec = attemptsMap?.[problemId];
  if (isSolvedRecord(rec)) return "solved";
  if (rec?.status === "attempted") return "attempted";
  return "todo";
}

function renderSolvedRingCard(stats, { title = "Solved Progress", subtitle = "", overallSolved = 0, streakDays = 0 } = {}) {
  const deg = Math.round((stats.percent / 100) * 360);
  const rows = [
    { key: "easy", label: "Easy", color: "is-easy" },
    { key: "medium", label: "Medium", color: "is-medium" },
    { key: "hard", label: "Hard", color: "is-hard" },
  ]
    .map((tier) => {
      const bucket = stats[tier.key];
      const pct = bucket.total ? Math.round((bucket.solved / bucket.total) * 100) : 0;
      return `<div class="arena-diff-row">
        <div class="arena-diff-head">
          <span class="arena-diff-name ${tier.color}">${tier.label}</span>
          <span class="arena-diff-val"><b>${bucket.solved}</b><small> / ${bucket.total}</small></span>
        </div>
        <div class="arena-diff-bar"><span class="${tier.color}" style="width:${pct}%"></span></div>
      </div>`;
    })
    .join("");

  return `<aside class="arena-stats-card" aria-label="${escapeHTML(title)}">
    <div class="arena-stats-ring-wrap">
      <div class="arena-ring" style="--ring-deg:${deg}deg">
        <div class="arena-ring-inner">
          <b id="arena-solved-count">${stats.solved}</b>
          <span>/ ${stats.total}</span>
          <small>Solved</small>
        </div>
      </div>
      <div class="arena-stats-meta">
        <h3>${escapeHTML(title)}</h3>
        <p>${escapeHTML(subtitle || `${stats.percent}% complete · ${stats.attempted} in progress`)}</p>
        <div class="arena-mini-pills">
          <span class="arena-mini-pill">${icon("check-circle", 13)} All-time solved: <b>${overallSolved}</b></span>
          <span class="arena-mini-pill is-flame">${icon("flame", 13)} <b>${streakDays}</b> day streak</span>
        </div>
      </div>
    </div>
    <div class="arena-diff-list">${rows}</div>
  </aside>`;
}

function renderTrackProblemCards(attemptsMap) {
  const tracks = orderedTracks();
  return tracks
    .map((track) => {
      const arena = getArenaProblems(track.id);
      const full = getTrackProblemCatalog(track.id, { includeSyllabus: true });
      const arenaStats = computeProblemStats(arena, attemptsMap);
      const fullStats = computeProblemStats(full, attemptsMap);
      const nextUnsolved =
        arena.find((item) => !isSolvedRecord(attemptsMap[item.id])) ||
        full.find((item) => !isSolvedRecord(attemptsMap[item.id])) ||
        arena[0] ||
        full[0];
      const pct = arenaStats.total ? Math.round((arenaStats.solved / arenaStats.total) * 100) : 0;
      const trackHref = `problems.html?track=${encodeURIComponent(track.id)}`;
      const solveHref = problemArenaHref(nextUnsolved, { fromPage: "practice" });

      return `<article class="arena-track-card" data-track-card="${escapeHTML(track.id)}">
        <div class="arena-track-card-top">
          <span class="arena-track-badge">
            <span class="arena-track-dot" style="background:${escapeHTML(track.color || "#e8591c")}"></span>
            ${escapeHTML(trackBadgeLabel(track))}
          </span>
          <span class="arena-track-solved-chip">
            <b>${arenaStats.solved}</b> / ${arenaStats.total} challenges
          </span>
        </div>
        <h3>${escapeHTML(track.title)}</h3>
        <p>${escapeHTML(track.tagline || "")}</p>
        <div class="arena-track-progress">
          <div class="arena-track-bar"><span style="width:${pct}%;background:${escapeHTML(track.color || "#e8591c")}"></span></div>
          <div class="arena-track-counts">
            <span>Arena: <b>${arenaStats.solved}/${arenaStats.total}</b></span>
            <span>Total w/ Lessons: <b>${fullStats.solved}/${fullStats.total}</b></span>
          </div>
        </div>
        <div class="arena-track-card-actions">
          <a class="btn btn-primary btn-sm" href="${escapeHTML(trackHref)}">
            ${icon("list", 14)} Track Problem Page
          </a>
          <a class="btn btn-secondary btn-sm" href="${escapeHTML(solveHref)}">
            ${icon("play", 14)} ${arenaStats.solved ? "Continue" : "Quick Solve"}
          </a>
        </div>
      </article>`;
    })
    .join("");
}

export function renderArenaBrowser(mount, options = {}) {
  if (!mount) return;
  const mode = options.mode === "track" ? "track" : "hub";
  const initialTrack = mode === "track" ? options.trackId || "python" : options.trackId || "all";

  const state = {
    trackId: initialTrack,
    scope: options.initialScope || "arena",
    difficulty: "all",
    status: "all",
    category: "all",
    query: "",
  };

  function render() {
    const attemptsMap = getAttempts();
    const solvedMap = getSolved();
    const summary = computeGlobalSolvedSummary(attemptsMap);
    const activeTrackObj = state.trackId !== "all" ? getTrack(state.trackId) : null;

    const fullScopeCatalog = getScopedCatalog({
      trackId: mode === "track" ? state.trackId : state.trackId === "all" ? "" : state.trackId,
      scope: state.scope,
    });
    const fullAllCatalog = getScopedCatalog({
      trackId: mode === "track" ? state.trackId : state.trackId === "all" ? "" : state.trackId,
      scope: "all",
    });
    const arenaOnlyCatalog = getScopedCatalog({
      trackId: mode === "track" ? state.trackId : state.trackId === "all" ? "" : state.trackId,
      scope: "arena",
    });
    const syllabusOnlyCatalog = getScopedCatalog({
      trackId: mode === "track" ? state.trackId : state.trackId === "all" ? "" : state.trackId,
      scope: "syllabus",
    });

    const heroStats = computeProblemStats(fullScopeCatalog, attemptsMap);
    const categories = Array.from(new Set(fullScopeCatalog.map((p) => p.displayCategory))).sort();
    if (state.category !== "all" && !categories.includes(state.category)) {
      state.category = "all";
    }

    const needle = state.query.trim().toLowerCase();
    const filtered = fullScopeCatalog.filter((problem) => {
      if (state.difficulty !== "all" && normalizeDifficulty(problem.difficulty) !== state.difficulty) return false;
      const st = problemStatusOf(problem.id, attemptsMap);
      if (state.status !== "all" && st !== state.status) return false;
      if (state.category !== "all" && problem.displayCategory !== state.category) return false;
      if (needle) {
        const hay = `${problem.displayIndex} ${problem.title} ${problem.displayCategory} ${(problem.tags || []).join(" ")}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });

    const unsolvedPool = fullScopeCatalog.filter((p) => !isSolvedRecord(solvedMap[p.id]));
    const nextTarget = unsolvedPool[0] || fullScopeCatalog[0];
    const fromPage = mode === "track" ? "problems" : "practice";

    const trackTabsHtml = mode === "track"
      ? `<nav class="arena-track-tabs" aria-label="Track problem pages">
          <a class="arena-track-back" href="practice.html">${icon("arrow-left", 14)} All Practice</a>
          <div class="arena-track-tab-group">
            ${orderedTracks()
              .map((t) => {
                const tArena = getArenaProblems(t.id);
                const tStats = computeProblemStats(tArena, attemptsMap);
                const isActive = t.id === state.trackId;
                return `<a class="arena-track-tab${isActive ? " is-active" : ""}" href="problems.html?track=${encodeURIComponent(t.id)}" ${isActive ? 'aria-current="page"' : ""}>
                  <span class="arena-track-dot" style="background:${escapeHTML(t.color || "#e8591c")}"></span>
                  <span>${escapeHTML(t.title)}</span>
                  <small>${tStats.solved}/${tStats.total}</small>
                </a>`;
              })
              .join("")}
          </div>
        </nav>`
      : "";

    const heroTitle = mode === "track" && activeTrackObj
      ? `${activeTrackObj.title} Problems`
      : "LeetCode-Style Practice Arena";
    const heroCopy = mode === "track" && activeTrackObj
      ? `${activeTrackObj.tagline} Solve focused challenges right in the split-pane editor and track your live completion rate.`
      : "Solve standalone coding challenges sorted by difficulty and topic, or open any track's dedicated problem page.";

    const trackQuickAction = mode === "track" && state.trackId === "python"
      ? `<a class="btn btn-ghost btn-sm" href="roadmap.html">${icon("roadmap", 14)} Python Roadmap</a>`
      : mode === "track"
        ? `<a class="btn btn-ghost btn-sm" href="practice.html">${icon("practice", 14)} All Tracks Arena</a>`
        : `<a class="btn btn-ghost btn-sm" href="roadmap.html">${icon("roadmap", 14)} Learning Roadmap</a>`;

    const hubTrackPills = mode === "hub"
      ? `<div class="arena-filter-pills" role="group" aria-label="Filter by track">
          <button type="button" class="arena-pill${state.trackId === "all" ? " is-active" : ""}" data-filter-track="all">All Tracks</button>
          ${orderedTracks()
            .map(
              (t) => `<button type="button" class="arena-pill${state.trackId === t.id ? " is-active" : ""}" data-filter-track="${escapeHTML(t.id)}">
                <span class="arena-track-dot" style="background:${escapeHTML(t.color || "#e8591c")}"></span>
                ${escapeHTML(t.title)}
              </button>`
            )
            .join("")}
        </div>`
      : "";

    const rowsHtml = filtered.length
      ? filtered
          .map((problem) => {
            const status = problemStatusOf(problem.id, attemptsMap);
            const diff = normalizeDifficulty(problem.difficulty);
            const href = problemArenaHref(problem, { fromPage });
            const statusBadge = status === "solved"
              ? `<span class="arena-status is-solved" title="Solved">${icon("check-circle", 17)}</span>`
              : status === "attempted"
                ? `<span class="arena-status is-attempted" title="Attempted">${icon("clock", 16)}</span>`
                : `<span class="arena-status is-todo" title="Unsolved"><span class="arena-todo-ring"></span></span>`;
            const kindChip = problem.isArena
              ? `<span class="arena-kind-tag">Challenge</span>`
              : `<span class="arena-kind-tag is-lesson">Lesson</span>`;
            const actionLabel = status === "solved" ? "Review" : status === "attempted" ? "Resume" : "Solve";
            const mins = Number(problem.estimatedMinutes) || (diff === "hard" ? 20 : diff === "medium" ? 14 : 10);

            return `<a class="arena-row${status === "solved" ? " is-solved" : ""}" href="${escapeHTML(href)}" data-problem-row="${escapeHTML(problem.id)}">
              <div class="arena-col-status">${statusBadge}</div>
              <div class="arena-col-num">#${problem.displayIndex}</div>
              <div class="arena-col-title">
                <div class="arena-title-line">
                  <span class="arena-title-text">${escapeHTML(problem.title)}</span>
                  ${kindChip}
                </div>
                <div class="arena-sub-meta">
                  <span class="arena-track-chip">
                    <span class="arena-track-dot" style="background:${escapeHTML(problem.displayTrackColor)}"></span>
                    ${escapeHTML(problem.displayTrackTitle)}
                  </span>
                  <span class="arena-cat-chip">${escapeHTML(problem.displayCategory)}</span>
                </div>
              </div>
              <div class="arena-col-cat">${escapeHTML(problem.displayCategory)}</div>
              <div class="arena-col-diff"><span class="arena-diff-pill is-${diff}">${diff.charAt(0).toUpperCase() + diff.slice(1)}</span></div>
              <div class="arena-col-time">${mins} min</div>
              <div class="arena-col-action"><span class="arena-solve-cta${status === "solved" ? " is-review" : ""}">${actionLabel} ${icon("arrow-right", 13)}</span></div>
            </a>`;
          })
          .join("")
      : `<div class="arena-empty">
          <p>No problems match your current filters.</p>
          <button type="button" class="btn btn-secondary btn-sm" data-reset-filters>Reset filters</button>
        </div>`;

    mount.innerHTML = `<div class="arena-shell">
      ${trackTabsHtml}
      <section class="arena-hero">
        <div class="arena-hero-copy">
          <div class="arena-hero-badges">
            <span class="eyebrow">${icon("code", 13)} ${mode === "track" ? "Track Problemset" : "Coding Practice"}</span>
            ${activeTrackObj ? `<span class="arena-track-pill-static"><span class="arena-track-dot" style="background:${escapeHTML(activeTrackObj.color)}"></span>${escapeHTML(activeTrackObj.language || "Python")}</span>` : ""}
          </div>
          <h1>${escapeHTML(heroTitle)}</h1>
          <p>${escapeHTML(heroCopy)}</p>
          <div class="arena-hero-actions">
            ${nextTarget ? `<a class="btn btn-primary btn-sm" id="arena-next-cta" href="${escapeHTML(problemArenaHref(nextTarget, { fromPage }))}">${icon("play", 14)} ${heroStats.solved ? "Solve Next Problem" : "Start First Challenge"}</a>` : ""}
            <button type="button" class="btn btn-secondary btn-sm" id="arena-random-cta">${icon("spark", 14)} Pick Random</button>
            ${trackQuickAction}
          </div>
        </div>
        ${renderSolvedRingCard(heroStats, {
          title: mode === "track" && activeTrackObj ? `${activeTrackObj.title} Solved` : "Arena Solved",
          subtitle: `${heroStats.solved} of ${heroStats.total} shown problems solved`,
          overallSolved: summary.totalUniqueSolved,
          streakDays: summary.streak.current,
        })}
      </section>

      ${mode === "hub" ? `
      <section class="arena-tracks-section" aria-label="Track problem pages">
        <div class="arena-section-head">
          <div>
            <h2>Track Problem Pages</h2>
            <p>Each track has its own problem page and live solved counter.</p>
          </div>
        </div>
        <div class="arena-track-grid">
          ${renderTrackProblemCards(attemptsMap)}
        </div>
      </section>` : ""}

      <section class="arena-directory" aria-label="Problem list">
        <div class="arena-controls">
          <div class="arena-controls-row">
            <div class="segmented arena-scope-segmented" role="group" aria-label="Problem set scope">
              <button type="button" class="segment${state.scope === "arena" ? " is-active" : ""}" data-scope="arena">Coding Challenges (${arenaOnlyCatalog.length})</button>
              <button type="button" class="segment${state.scope === "all" ? " is-active" : ""}" data-scope="all">All Track Problems (${fullAllCatalog.length})</button>
              <button type="button" class="segment${state.scope === "syllabus" ? " is-active" : ""}" data-scope="syllabus">Lesson Drills (${syllabusOnlyCatalog.length})</button>
            </div>
            <div class="arena-status-pills" role="group" aria-label="Filter by solve status">
              <button type="button" class="arena-pill${state.status === "all" ? " is-active" : ""}" data-status="all">All Status</button>
              <button type="button" class="arena-pill${state.status === "todo" ? " is-active" : ""}" data-status="todo">Todo</button>
              <button type="button" class="arena-pill${state.status === "solved" ? " is-active" : ""}" data-status="solved">Solved</button>
              <button type="button" class="arena-pill${state.status === "attempted" ? " is-active" : ""}" data-status="attempted">Attempted</button>
            </div>
          </div>
          <div class="arena-controls-row">
            ${hubTrackPills}
            <div class="arena-diff-pills" role="group" aria-label="Filter by difficulty">
              <button type="button" class="arena-pill${state.difficulty === "all" ? " is-active" : ""}" data-diff="all">All Levels</button>
              <button type="button" class="arena-pill is-easy${state.difficulty === "easy" ? " is-active" : ""}" data-diff="easy">Easy</button>
              <button type="button" class="arena-pill is-medium${state.difficulty === "medium" ? " is-active" : ""}" data-diff="medium">Medium</button>
              <button type="button" class="arena-pill is-hard${state.difficulty === "hard" ? " is-active" : ""}" data-diff="hard">Hard</button>
            </div>
            <div class="arena-search-group">
              <select class="select arena-cat-select" aria-label="Filter by category" id="arena-category-select">
                <option value="all">All categories (${categories.length})</option>
                ${categories
                  .map(
                    (cat) => `<option value="${escapeHTML(cat)}"${state.category === cat ? " selected" : ""}>${escapeHTML(cat)}</option>`
                  )
                  .join("")}
              </select>
              <div class="search-wrap arena-search-wrap">
                ${icon("search", 15)}
                <input id="arena-search-input" class="input" type="search" value="${escapeHTML(state.query)}" placeholder="Search title, tag, or #..." aria-label="Search coding problems" />
              </div>
            </div>
          </div>
        </div>

        <div class="arena-table-card">
          <div class="arena-table-bar">
            <span id="arena-result-summary">Showing <b>${filtered.length}</b> of <b>${fullScopeCatalog.length}</b> problems · <b>${heroStats.solved}</b> solved</span>
            ${(state.difficulty !== "all" || state.status !== "all" || state.category !== "all" || state.query || (mode === "hub" && state.trackId !== "all"))
              ? `<button type="button" class="arena-clear-link" data-reset-filters>Clear filters</button>`
              : ""}
          </div>
          <div class="arena-table-head" aria-hidden="true">
            <div>Status</div>
            <div>#</div>
            <div>Problem</div>
            <div>Topic</div>
            <div>Difficulty</div>
            <div>Est.</div>
            <div>Action</div>
          </div>
          <div class="arena-table-body">
            ${rowsHtml}
          </div>
        </div>
      </section>
    </div>`;

    wireEvents(unsolvedPool, fullScopeCatalog, fromPage);
  }

  function wireEvents(unsolvedPool, fullScopeCatalog, fromPage) {
    mount.querySelectorAll("[data-scope]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.scope = btn.dataset.scope || "arena";
        render();
      });
    });

    mount.querySelectorAll("[data-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.status = btn.dataset.status || "all";
        render();
      });
    });

    mount.querySelectorAll("[data-diff]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.difficulty = btn.dataset.diff || "all";
        render();
      });
    });

    mount.querySelectorAll("[data-filter-track]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.trackId = btn.dataset.filterTrack || "all";
        state.category = "all";
        render();
      });
    });

    mount.querySelector("#arena-category-select")?.addEventListener("change", (event) => {
      state.category = event.target.value || "all";
      render();
    });

    const searchEl = mount.querySelector("#arena-search-input");
    if (searchEl) {
      searchEl.addEventListener("input", (event) => {
        const pos = event.target.selectionStart;
        state.query = event.target.value;
        render();
        const freshInput = mount.querySelector("#arena-search-input");
        if (freshInput) {
          freshInput.focus();
          if (typeof pos === "number") freshInput.setSelectionRange(pos, pos);
        }
      });
    }

    mount.querySelectorAll("[data-reset-filters]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.difficulty = "all";
        state.status = "all";
        state.category = "all";
        state.query = "";
        if (mode === "hub") state.trackId = "all";
        render();
      });
    });

    mount.querySelector("#arena-random-cta")?.addEventListener("click", () => {
      const pool = unsolvedPool.length ? unsolvedPool : fullScopeCatalog;
      if (!pool.length) return;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      window.location.href = problemArenaHref(pick, { fromPage });
    });
  }

  render();
  return { refresh: render };
}
