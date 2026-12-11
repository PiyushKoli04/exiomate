import { computeHeatmapMetrics } from "./render-profile-svg.js?v=20261211d";

export const ALGOVERSE_START = "<!-- ALGOVERSE:START -->";
export const ALGOVERSE_END = "<!-- ALGOVERSE:END -->";
export const PROFILE_SVG_PATH = "algoverse-stats.svg";
export const PROFILE_DATA_PATH = "algoverse-data.json";
export const PROFILE_WORKFLOW_PATH = ".github/workflows/algoverse-profile.yml";
export const PROFILE_BUILD_SCRIPT_PATH = "scripts/build-profile-page.js";

function shieldValue(value) {
  return encodeURIComponent(
    String(value ?? "")
      .replace(/-/g, "--")
      .replace(/_/g, "__")
  );
}

function escapeHtmlAttr(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export const CANONICAL_SITE_ORIGIN = "https://exiomate.syntaxsyndicate.co.in";

export function normalizeSiteOrigin(siteOrigin = CANONICAL_SITE_ORIGIN) {
  return String(siteOrigin || CANONICAL_SITE_ORIGIN).replace(/\/+$/, "");
}

export function publicProfileLink(profile = {}, { siteOrigin = "" } = {}) {
  const origin = normalizeSiteOrigin(siteOrigin || CANONICAL_SITE_ORIGIN);
  const username = String(profile?.username || "").trim();
  if (username) return `${origin}/profile.html?user=${encodeURIComponent(username)}`;
  if (profile?.uid) return `${origin}/profile.html?u=${encodeURIComponent(profile.uid)}`;
  return `${origin}/profile.html`;
}

export function canonicalPublicProfileLink(profile = {}) {
  return publicProfileLink(profile, { siteOrigin: CANONICAL_SITE_ORIGIN });
}

export function buildProfileSection({
  displayName = "Learner",
  username = "",
  login = "",
  repo = "",
  branch = "main",
  tracks = [],
  currentStreak = 0,
  totalSolved = 0,
  activeTrackTitle = "Python Mastery",
  publicProfileUrl = "",
  uid = "",
  siteOrigin = "",
  svgAlt = "EXIOMATE activity",
} = {}) {
  const owner = String(login || "").trim();
  const repoName = String(repo || owner).trim();
  const ref = String(branch || "main").trim() || "main";
  const trackNames = (Array.isArray(tracks) ? tracks : [])
    .map((item) => String(item || "").trim())
    .filter(Boolean);
  const trackLine = trackNames.length ? trackNames.join(" · ") : activeTrackTitle || "";

  const nameClean = String(displayName || username || owner || "Learner").trim();
  const banner = trackLine ? `**${nameClean}** · ${trackLine}` : `**${nameClean}**`;

  const streakNum = Math.max(0, Number(currentStreak) || 0);
  const solvedNum = Math.max(0, Number(totalSolved) || 0);
  const trackLabel = String(activeTrackTitle || trackNames[0] || "Python Mastery").trim();

  const svgUrl = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/${encodeURIComponent(ref)}/${PROFILE_SVG_PATH}`;
  const streakBadge = `https://img.shields.io/badge/streak-${shieldValue(`${streakNum} ${streakNum === 1 ? "day" : "days"}`)}-ed7d3a?style=flat-square`;
  const solvedBadge = `https://img.shields.io/badge/solved-${shieldValue(`${solvedNum} problems`)}-1b1b1d?style=flat-square`;
  const trackBadge = `https://img.shields.io/badge/track-${shieldValue(trackLabel)}-3b82a0?style=flat-square`;

  const profileHref = publicProfileUrl || publicProfileLink({ uid, username }, { siteOrigin });

  return [
    ALGOVERSE_START,
    banner,
    "",
    `<p><img src="${escapeHtmlAttr(svgUrl)}" alt="${escapeHtmlAttr(svgAlt)}" /></p>`,
    "",
    `![Current streak](${streakBadge}) ![Problems solved](${solvedBadge}) ![Active track](${trackBadge})`,
    "",
    `[View live EXIOMATE profile →](${profileHref})`,
    ALGOVERSE_END,
  ].join("\n");
}

export function mergeProfileReadme(existingContent = "", generatedBlock = "") {
  const existing = String(existingContent || "");
  const block = String(generatedBlock || "").trim();
  const startIdx = existing.indexOf(ALGOVERSE_START);
  const endIdx = existing.indexOf(ALGOVERSE_END);

  if (startIdx !== -1 && endIdx > startIdx) {
    const before = existing.slice(0, startIdx);
    const after = existing.slice(endIdx + ALGOVERSE_END.length);
    return `${before}${block}${after}`;
  }

  const trimmed = existing.replace(/\s+$/, "");
  if (!trimmed) return `${block}\n`;
  return `${trimmed}\n\n${block}\n`;
}

export function buildProfileDataJson({
  profile = {},
  solved = {},
  login = "",
  repo = "",
  activeTrackTitle = "Python Mastery",
  trackTitles = [],
  siteOrigin = "",
  pagesUrl = "",
  updatedAt = "",
} = {}) {
  const heatmap = {};
  for (const [k, v] of Object.entries(profile?.heatmap || {})) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Number(v) > 0) heatmap[k] = Number(v);
  }
  const metrics = computeHeatmapMetrics(heatmap);
  const records = Object.values(Array.isArray(solved) ? solved : solved || {})
    .filter((rec) => rec && rec.problemId && rec.status !== "attempted")
    .sort((a, b) => new Date(b.solvedAt || b.lastAttemptAt || 0) - new Date(a.solvedAt || a.lastAttemptAt || 0))
    .slice(0, 15)
    .map((rec) => ({
      problemId: rec.problemId,
      title: rec.title || rec.problemId,
      difficulty: rec.difficulty || "easy",
      solvedAt: rec.solvedAt || rec.lastAttemptAt || null,
    }));

  const resolvedOrigin = normalizeSiteOrigin(siteOrigin);
  const resolvedPages =
    pagesUrl ||
    (login && repo ? `https://${String(login).toLowerCase()}.github.io/${repo}/` : "");

  return {
    version: 1,
    brand: "EXIOMATE",
    displayName: String(profile?.displayName || login || "Learner").trim(),
    username: String(profile?.username || login || "").trim(),
    bio: String(profile?.bio || "").trim(),
    tracks: Array.isArray(trackTitles) && trackTitles.length ? trackTitles : [activeTrackTitle].filter(Boolean),
    activeTrack: profile?.onboarding?.activeTrack || "python",
    activeTrackTitle,
    currentStreak: Math.max(0, Number(profile?.currentStreak) || 0),
    longestStreak: Math.max(Number(profile?.longestStreak) || 0, Number(profile?.currentStreak) || 0),
    totalSolved: Math.max(0, Number(profile?.totalSolved) || records.length),
    solvedByDifficulty: {
      easy: Number(profile?.solvedByDifficulty?.easy) || 0,
      medium: Number(profile?.solvedByDifficulty?.medium) || 0,
      hard: Number(profile?.solvedByDifficulty?.hard) || 0,
    },
    trackStats: profile?.trackStats || {},
    activeDays: metrics.activeDays,
    totalActions: metrics.totalActions,
    actionsThisWeek: metrics.actionsThisWeek,
    busiestDay: metrics.bestEntry ? { date: metrics.bestEntry[0], count: metrics.bestEntry[1] } : null,
    heatmap,
    recentSolved: records,
    publicProfileUrl: publicProfileLink(profile, { siteOrigin: resolvedOrigin }),
    pagesUrl: resolvedPages,
    updatedAt: updatedAt || new Date().toISOString(),
  };
}

export function buildProfileWorkflowYml() {
  return `name: Build EXIOMATE Profile Page

on:
  push:
    paths:
      - "${PROFILE_DATA_PATH}"
  workflow_dispatch:

permissions:
  contents: write

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "20"

      - name: Build static profile HTML
        run: node ${PROFILE_BUILD_SCRIPT_PATH}

      - name: Deploy static page to gh-pages
        run: |
          DIST_DIR=$(mktemp -d)
          cp -r dist/. "$DIST_DIR"/
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          if git ls-remote --exit-code --heads origin gh-pages >/dev/null 2>&1; then
            git fetch origin gh-pages
            git checkout -B gh-pages origin/gh-pages
            git rm -rf --ignore-unmatch . >/dev/null 2>&1 || true
          else
            git checkout --orphan gh-pages
            git rm -rf --ignore-unmatch . >/dev/null 2>&1 || true
          fi
          cp -r "$DIST_DIR"/. .
          git add -A
          if ! git diff --cached --quiet; then
            git commit -m "chore(exiomate): publish static profile page"
            git push origin gh-pages
          fi
`;
}

export function buildProfilePageScript() {
  return `const fs = require("node:fs");
const path = require("node:path");

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const dataPath = path.resolve("algoverse-data.json");
const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const name = data.displayName || "Learner";
const username = data.username || "";
const bio = data.bio || "";
const tracks = Array.isArray(data.tracks) && data.tracks.length ? data.tracks : [data.activeTrackTitle || "Python Mastery"];
const solved = Number(data.totalSolved) || 0;
const streak = Number(data.currentStreak) || 0;
const longest = Number(data.longestStreak) || 0;
const diff = data.solvedByDifficulty || { easy: 0, medium: 0, hard: 0 };
const liveUrl = data.publicProfileUrl || "https://exiomate.syntaxsyndicate.co.in/profile.html";
const pagesUrl = data.pagesUrl || "";
const recent = Array.isArray(data.recentSolved) ? data.recentSolved : [];
const title = \`\${name}\${username ? \` (@\${username})\` : ""} — EXIOMATE Coding Portfolio\`;
const desc = \`\${name} has solved \${solved} coding problems on EXIOMATE with a \${streak}-day streak across \${tracks.join(", ")}.\`;

const ldJson = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  "name": title,
  "description": desc,
  ...(pagesUrl ? { "url": pagesUrl } : {}),
  "dateModified": data.updatedAt || new Date().toISOString(),
  "mainEntity": {
    "@type": "Person",
    "name": name,
    ...(username ? { "alternateName": \`@\${username}\` } : {}),
    ...(bio ? { "description": bio } : {}),
    "sameAs": [liveUrl],
  },
}).replace(/</g, "\\\\u003c");

const html = \`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>\${esc(title)}</title>
  <meta name="description" content="\${esc(desc)}" />
  <meta name="robots" content="index, follow" />
  \${pagesUrl ? \`<link rel="canonical" href="\${esc(pagesUrl)}" />\` : ""}
  <meta property="og:type" content="profile" />
  <meta property="og:title" content="\${esc(title)}" />
  <meta property="og:description" content="\${esc(desc)}" />
  <script type="application/ld+json">\${ldJson}</script>
  <style>
    :root { color-scheme: dark; --bg: #0e0e10; --card: #1b1b1d; --line: #2c2c30; --ink: #f2f2f2; --muted: #9a9a9e; --accent: #ed7d3a; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: Inter, system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--ink); line-height: 1.5; }
    main { max-width: 900px; margin: 0 auto; padding: clamp(20px, 4vw, 44px) 18px 56px; display: grid; gap: 18px; }
    .card { background: var(--card); border: 1px solid var(--line); border-radius: 20px; padding: clamp(18px, 3vw, 26px); }
    .eyebrow { color: var(--accent); font-size: 12px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; }
    h1 { margin: 6px 0 4px; font-size: clamp(1.5rem, 3.5vw, 2.2rem); letter-spacing: -0.02em; }
    .handle { color: var(--muted); font-size: 0.92rem; }
    .bio { margin: 12px 0 0; color: #d1d1d4; }
    .tracks { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
    .chip { display: inline-flex; padding: 5px 12px; border-radius: 999px; background: #26262a; border: 1px solid var(--line); font-size: 13px; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
    .stat { background: #212125; border: 1px solid var(--line); border-radius: 14px; padding: 14px 16px; }
    .stat span { display: block; color: var(--muted); font-size: 12px; }
    .stat strong { display: block; font-size: 1.45rem; margin-top: 4px; }
    .svg-wrap img { width: 100%; height: auto; display: block; border-radius: 14px; }
    ul { margin: 12px 0 0; padding-left: 18px; display: grid; gap: 8px; }
    li { color: #d1d1d4; }
    a.cta { display: inline-block; margin-top: 14px; background: var(--accent); color: #fff; text-decoration: none; font-weight: 600; padding: 10px 18px; border-radius: 999px; }
    footer { color: var(--muted); font-size: 12.5px; text-align: center; }
  </style>
</head>
<body>
  <main>
    <section class="card">
      <div class="eyebrow">EXIOMATE Learning Snapshot</div>
      <h1>\${esc(name)}</h1>
      \${username ? \`<div class="handle">@\${esc(username)}</div>\` : ""}
      \${bio ? \`<p class="bio">\${esc(bio)}</p>\` : ""}
      <div class="tracks">\${tracks.map((t) => \`<span class="chip">\${esc(t)}</span>\`).join("")}</div>
      <a class="cta" href="\${esc(liveUrl)}">Open live EXIOMATE profile →</a>
    </section>

    <section class="stats" aria-label="Progress summary">
      <div class="stat"><span>Problems solved</span><strong>\${solved}</strong></div>
      <div class="stat"><span>Current streak</span><strong>\${streak} \${streak === 1 ? "day" : "days"}</strong></div>
      <div class="stat"><span>Longest streak</span><strong>\${longest} \${longest === 1 ? "day" : "days"}</strong></div>
      <div class="stat"><span>By difficulty</span><strong>\${diff.easy || 0}E · \${diff.medium || 0}M · \${diff.hard || 0}H</strong></div>
    </section>

    <section class="card svg-wrap">
      <h2 style="margin:0 0 12px;font-size:1.1rem">Work activity</h2>
      <img src="algoverse-stats.svg" alt="\${esc(name)} EXIOMATE activity heatmap" />
    </section>

    <section class="card">
      <h2 style="margin:0;font-size:1.1rem">Recent solved problems</h2>
      \${recent.length
        ? \`<ul>\${recent.map((r) => \`<li><strong>\${esc(r.title)}</strong> (\${esc(r.difficulty)})\${r.solvedAt ? \` — \${esc(String(r.solvedAt).slice(0, 10))}\` : ""}</li>\`).join("")}</ul>\`
        : \`<p class="handle" style="margin-top:10px">Problems solved after enabling sync will appear here automatically.</p>\`}
    </section>

    <footer>Static SEO portfolio snapshot synced from EXIOMATE · Last updated \${esc(String(data.updatedAt || "").slice(0, 10))}</footer>
  </main>
</body>
</html>
\`;

fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync(path.join("dist", "index.html"), html, "utf8");
fs.writeFileSync(path.join("dist", ".nojekyll"), "", "utf8");
if (fs.existsSync("algoverse-stats.svg")) {
  fs.copyFileSync("algoverse-stats.svg", path.join("dist", "algoverse-stats.svg"));
}
`;
}

