# EXIOMATE (formerly AlgoVerse) Multi-Track Build Prompt

> Saved reference of the full multi-track platform build specification and current progress state.
>
> **Current Status Snapshot (as of December 6, 2026):**
> - **Phase 1 (Foundation):** Complete (`core/interpreter.js` extended with tests in `scripts_test.mjs`, `data/catalog.js`, `data/tracks/dsa.js`, `firestore.indexes.json`, `firebase/queries.js`, `scripts_query_audit.mjs`).
> - **Phase 2 (Learning Flow):** Partially implemented (`assets/js/lesson-state.js`, `assets/js/lesson-flow.js`, `assets/js/lesson-ui.js`, `topic.html` / `topic.js`, `practice.html` / `practice.js`; dashboard & roadmap hero updates and Phase 3–9 remain).
> - **Pre-Phase-3 Milestone (Current Focus):** Brand migration to **EXIOMATE** (`exiomate.syntaxsyndicate.co.in`), comprehensive mobile UX across all pages, and automated SEO + `sitemap.xml` + `robots.txt` via GitHub Actions.

---

## 1. Role and goal

You are a senior full-stack engineer and product designer. Turn AlgoVerse (now **EXIOMATE**), a static DSA visualizer, into a multi-track learning platform with a clear **Study → Try → Practice** flow, GitHub push per course, a test-mode premium layer, an admin panel and an indexed database. Keep it a static site on GitHub Pages plus Firebase. Do not rewrite what already works; extend it.

Work in phases (section 12). After each phase, run the checks listed in section 11 and show the result before starting the next phase. If a requirement here conflicts with a hard constraint in section 2, keep the constraint, explain why, and propose the closest alternative.

---

## 2. Current codebase and hard constraints

Read these files before changing anything: `README.md`, `firebase/firestore.js`, `firebase/auth.js`, `firestore.rules`, `assets/js/app.js`, `assets/js/pages/{dashboard,roadmap,topic,practice,progress,settings}.js`, `data/topics.js`, `data/problems.js`, `data/problems/_helpers.js`, `core/interpreter.js`, `engines/index.js`.

### What exists today

- Vanilla ES modules, no build step, hosted on GitHub Pages. Firebase Auth (email and Google) and Firestore. A local demo mode runs when the Firebase config holds placeholders.
- 16 DSA levels (`data/topics.js`), 36 problems (`data/problems/part1-4.js`), each with prompt, tests, hints, starter code and a reference solution.
- A browser-side Python interpreter (`core/interpreter.js`) that emits an event trace consumed by 12 visualizer engines in `engines/`.
- Local-first progress store with an offline queue and debounced Firestore sync (`firebase/firestore.js`).
- Firestore layout: `users/{uid}`, `users/{uid}/solved/{problemId}`, `users/{uid}/activity/{YYYY-MM}`, `usernames/{username}`.

### Known limits you must design around

- The interpreter originally had no list or dict comprehensions, f-strings, lambda, classes, try/except, isinstance, divmod, hex, or several string methods (`zfill`, `rjust`, `partition`, `format`). Tuples could not be sorted. Returning a dict leaked internal keys such as `string:a`. Extend the interpreter first (phase 1) and cover each addition with tests in `scripts_test.mjs`, or keep lesson code inside the supported subset.
- Java, SQL, JavaScript and data-science libraries cannot run in this interpreter. Section 3 names the runtime for each.
- The Firebase web config is public by design. Entitlements, roles and anything that grants money-equivalent access must be written only by trusted server code, never by client rules that let the owner write them.

### Hard constraints

1. Keep the app deployable as static files. Server code is limited to Firebase Cloud Functions in a separate `functions/` folder.
2. Keep every existing route, Firestore document and `localStorage` key working. Existing users must not lose progress. Add fields; do not rename them.
3. Keep demo mode working for every new feature, using `localStorage`.
4. No secrets in client code. GitHub tokens never go to Firestore.
5. Every new page uses the existing design tokens in `assets/css/base.css`, supports light and dark themes, and works at 360 px width.

---

## 3. Tracks and curriculum

Introduce a track as the top-level unit. Today's DSA content becomes track `dsa`. Create `data/tracks/<trackId>.js` per track and `data/catalog.js` that exposes `getTracks()`, `getTrack(id)`, `getTopic(id)`, `getProblem(id)`, `getProblemsForTopic(id)` across all tracks. `data/topics.js` and `data/problems/*` stay unchanged; the catalog wraps them. Every roadmap, dashboard, progress and practice page reads the active track from the catalog.

Track schema: `id`, `title`, `tagline`, `color`, `icon`, `language`, `runtime`, `levels[]`, `topics[]`, `problems[]`, `premiumTopicIds[]`, `githubRepoName`. Topic schema keeps today's fields and adds `lessonSteps[]` (section 5) and `track`.

| Track | Who it is for | Runtime that runs the learner's code | Launch scope |
| --- | --- | --- | --- |
| DSA (existing) | Interview prep | Existing interpreter | 16 levels, 36 problems |
| Python | Absolute beginners to confident scripters | Extended interpreter (phase 1), Pyodide for libraries later | 8 modules: basics, strings, lists and dicts, functions, comprehensions, files and text, recursion, mini projects |
| Data Science | Analysts and ML starters | Pyodide in a Web Worker with numpy, pandas, matplotlib, loaded on demand; small bundled CSV datasets | 8 modules: NumPy, pandas, cleaning, groupby, joins, visualization, statistics, a final analysis project |
| SQL and Databases | Backend and analytics roles | sql.js (SQLite in WebAssembly), result sets compared to the expected rows | 7 modules: SELECT, filtering, joins, aggregates, subqueries, indexes and query plans, schema design |
| Java | Backend and college curriculum | CheerpJ in the browser if it compiles and runs reliably; otherwise a clearly labelled structure-check mode that matches code against required patterns, never presented as execution | 7 modules: syntax, OOP, collections, exceptions, streams, concurrency basics, a small project |
| Cybersecurity | Beginners moving into security | Interpreter or Pyodide for defensive Python labs: hashing, password strength, log analysis, crypto basics, input validation; plus quiz and code-review challenges | 8 modules: CIA triad and threats, passwords and hashing, cryptography basics, web vulnerabilities (read and fix), network basics, log analysis, secure coding, a blue-team capstone |
| Web (HTML, CSS, JS) | Front-end beginners | Sandboxed iframe (`sandbox="allow-scripts"`), tests run through `postMessage` | 7 modules |
| AI and ML Basics | Curious learners | Pyodide with numpy | 6 modules: vectors, regression, gradient descent, classification, evaluation, overfitting |

### Content rules for every lesson

- Defensive security only. No exploit development, malware, or attack tooling. Vulnerable code appears only as something to read and fix.
- Each problem has a prompt, 3 or more tests, 4 layered hints, a reference solution and an estimated time. Run every reference solution in the test harness; a lesson with a failing solution does not ship.
- Write content as data files so it can be extended by the admin panel (section 9) without code changes.
- Free tier: DSA levels 1 to 8, Python modules 1 to 4, and the first two modules of every other track. Everything else is marked premium in `premiumTopicIds`.

---

## 4. Onboarding

Add `onboarding.html` and `assets/js/pages/onboarding.js`. A signed-in user whose profile has no `onboarding.done` is redirected there from `initAppPage()`, except existing users with `totalSolved > 0`, who are marked done with `tracks: ["dsa"]`.

Four short steps, one question per screen, a progress bar, Back and Skip on every step:

1. **Goal.** "What do you want to become?" Cards for: crack coding interviews, learn Python, become a data analyst or scientist, break into cybersecurity, learn Java for backend, learn SQL, build websites, understand AI and ML. Multi-select, maximum three. Each choice maps to one or more tracks.
2. **Level.** Beginner, some experience, or confident. Beginners start at module 1; confident users get a 5-question placement quiz per chosen track that sets the starting module.
3. **Time.** 15, 30 or 60 minutes a day. This sets the daily plan size and the streak target.
4. **GitHub (optional).** Explain in one sentence that finished lessons can be pushed to a repo per course so contributions show daily. Buttons: Connect GitHub, Skip for now.

Store `profile.onboarding = { done, goals[], tracks[], activeTrack, level, dailyMinutes, completedAt }`. Add these keys to the allow-list in `saveProfile()`.

Add `tracks.html`: a grid of all tracks with progress per track, a Start or Switch button, and a locked badge on premium modules. The header gets a track switcher chip showing the active track; switching it changes the roadmap, dashboard, progress and practice pages without a reload of the app shell.

The dashboard's primary button "Continue learning" must always open the exact next lesson step in the active track, not a list.

---

## 5. Learning flow and UX redesign

**The problem to fix.** Today the topic page stacks reading, a demo and the problem list in one long scroll with the same card style, so a learner cannot tell what to read, what to play with, and what counts as solving. The Practice button sits at the bottom of the page. The dashboard shows six competing blocks and no single next action.

**The fix:** every topic becomes a three-mode lesson with one persistent next action.

| Mode | Purpose | Visual identity | Main control | Counts toward progress |
| --- | --- | --- | --- | --- |
| Study | Read the idea in 2 to 4 short cards | Calm paper background, serif or large-body text, a blue "Study" badge with a book icon, no code editor | Next card | Yes, 1 step each |
| Interact | Play with the visualizer to see the idea run | Accent-coloured frame, a "Hands-on" badge with a play icon, controls pinned under the canvas | Play, step, change the input | Yes, when the learner steps through to the end once |
| Practice | Write code and pass tests | Dark editor panel, a "Practice" badge with a code icon, tests and hints beside it | Run and check | Yes, when all tests pass |

### Implementation requirements

1. **Lesson stepper.** Replace the long `topic.html` scroll with a stepper at the top: Study 1 → Study 2 → Interact → Practice 1 → Practice 2 → Done. Each step has a state (not started, current, done), is clickable once reached, and the current step is the only content in view. Persist the step in `profile.lessonProgress[topicId]`.
2. **Sticky action bar.** A bar fixed to the bottom of every lesson and practice view holds the one primary button, whose label changes with the step: "Next", "Try it", "Start problem", "Run and check", "Next problem". Back sits on its left. It never scrolls out of view and works with keyboard shortcuts (Enter, Ctrl+Enter).
3. **Practice layout.** At 1366 × 768 the problem statement, the editor, the Run and check button and the test result are all visible without scrolling. Hints open in a drawer. The visualizer is a collapsible side panel, closed by default on phones.
4. **Mode badges and colour rules.** Use the same badge, icon and accent colour for each mode on the roadmap cards, lesson stepper, dashboard and breadcrumbs. Add a legend on the first lesson of every track.
5. **Dashboard.** One hero card: "Continue: <lesson title> · <mode> · <minutes>" with a single button that deep-links to the exact step. Below it, today's plan as three links that open real lessons, then streak and progress. Remove blocks that do not lead to an action.
6. **Roadmap.** Each level card shows its Study, Interact and Practice step counts and one button, "Continue" or "Start". Locked premium modules show a lock and open the upgrade view, not a dead end.
7. **Feedback loop.** After a pass, show a completion card: what was learned, time spent, streak change, "Push to GitHub" (section 7) and "Next lesson" as the primary button.
8. **Accessibility.** Keyboard reachable stepper, visible focus, `aria-current="step"`, reduced-motion support for all animations, contrast of at least 4.5:1 in both themes.

**Acceptance test.** A new user reaches their first passing test in at most 5 clicks after onboarding, with no manual scrolling to find a button on a 1366 × 768 screen.

---

## 6. Visualizer improvements

Keep the event vocabulary in `core/execution-trace.js` and the engine interface in `engines/base-engine.js`. Improve what the learner sees and can do.

### Shared upgrades for every engine

1. **Plain-English narration.** Each step shows one sentence under the canvas, for example `"i = 2: compare nums[2] = 7 with the target 9"`. Generate it from the event payload; fall back to the event type only when no template exists.
2. **One colour language.** Active = blue, comparing = amber, changed or swapped = accent orange, finished = mint, error = red. Show a small legend inside every visualizer. Colour is never the only signal; add shape or label too.
3. **Labelled pointers.** Draw named arrows for `i`, `j`, `left`, `right`, `mid`, `slow`, `fast`, `head` under or above the element they point to.
4. **Code sync.** Highlight the executing line in the editor, and hovering a line previews its effect on the canvas.
5. **Side panels.** A variables watch table and, for recursion, a call stack panel. Both update per step and can be collapsed.
6. **Timeline.** A scrubber with tick marks, step counter, speed (0.25× to 4×), and keyboard shortcuts: Space play or pause, Left and Right step, Home reset.
7. **Edit the input.** In Interact mode the learner can change the input (array, string, graph edges, rows) in a small form and re-run. Validate and cap sizes so a trace stays under 1,600 events.
8. **Predict mode.** Optional "What happens next?" prompt that pauses before a step and asks the learner to click the cell or choose the outcome, then reveals it. Record accuracy in solved activity.
9. **Live cost counters.** Show comparisons, swaps, reads and writes so Big-O becomes visible.
10. **Performance and accessibility.** Render with SVG or canvas inside `requestAnimationFrame`, respect `prefers-reduced-motion` (jump between states instead of animating), and expose the narration text in an `aria-live` region.

### New engines needed for the new tracks

| Engine | Track | What it shows |
| --- | --- | --- |
| `table` | Data Science, SQL | A DataFrame or result set; highlights the rows and columns touched by each operation, filter, group and join |
| `join` | SQL | Two tables with matching keys drawn as lines, inner, left and outer results building up |
| `plot` | Data Science, AI/ML | Scatter, line and histogram, with the fitted line or decision boundary updating per step |
| `gradient` | AI/ML | A loss surface or curve with the parameter moving each step |
| `hash-pipeline` | Cybersecurity | Input blocks flowing through a hash or cipher, showing the avalanche effect and salting |
| `packet` | Cybersecurity | Nodes and packets moving across a network diagram, with a firewall rule table |
| `log` | Cybersecurity | A log stream with matching lines highlighted as a rule runs |
| `object` | Java, Python | Objects, fields and references as boxes and arrows |
| `dom` | Web | The DOM tree and computed styles for the iframe preview |

Register each in `engines/index.js` with `ENGINE_INFO`. Add a generic state-table fallback so a lesson without a custom engine still shows variables per step instead of a blank canvas.

---

## 7. GitHub integration

**Goal:** when a learner finishes a lesson, they push their own solution to one repository for that course, so their GitHub contribution graph reflects real daily work. Create `integrations/github.js` and a Connect GitHub card in Settings and in onboarding step 4.

### Connecting

- Primary: Firebase `GithubAuthProvider` with scope `public_repo`. If the user is already signed in, use `linkWithPopup` so the accounts merge; otherwise `signInWithPopup`. Read the OAuth access token from `GithubAuthProvider.credentialFromResult()` at that moment.
- Fallback that also works in demo mode: paste a fine-grained personal access token with Contents read and write on one repository.
- Store the token in `localStorage` only, under `algoverse:github`, with the GitHub login. Never write it to Firestore, logs or URLs. Store only non-secret data in the profile: `github: { login, repoByTrack, autoPush }`. A 401 response clears the token and shows a Reconnect button.
- Document the setup in `README.md`: enable the GitHub provider in Firebase, create a GitHub OAuth app, and add the callback URL Firebase shows.

### Pushing

1. One repo per track, default name `exiomate-<trackId>` (or `algoverse-<trackId>`). If it does not exist, create it with `POST /user/repos` (`public`, `auto_init: true`, a short description). Let the user choose another name or a private repo; warn that private contributions appear on the graph only if they enable "Include private contributions" in their GitHub profile.
2. File layout: `<level>-<topic-slug>/<problem-id>.<ext>` with a header comment holding title, difficulty, date and the track. Extensions: `.py`, `.java`, `.sql`, `.js`, `.ipynb` or `.py` for data science.
3. Use `PUT /repos/{owner}/{repo}/contents/{path}`. `GET` the file first to obtain its `sha` when updating. On 409 or 422, refetch the `sha` once and retry.
4. Commit message: `solve(<track>): <Problem title> [<difficulty>]`. Do not set a custom author or committer, so GitHub attributes the commit to the authenticated user. A commit counts on the contribution graph only if it lands on the default branch of a repo that is not a fork, with an email verified on the user's account.
5. Push only real work. Never create empty, scheduled or synthetic commits to fill the graph. Re-solving updates the file; it does not add noise.
6. If a push fails (offline, rate limit, expired token), keep it in a retry queue in `localStorage` and retry on the next page load. Show the state: pushed with a link to the commit, queued, or failed with a reason.
7. Show a Push to GitHub button on the completion card (section 5) and on every solved problem. Show the repo link and the last push time in Settings.

**Tests.** Unit-test the module with a mocked fetch: repo creation, create file, update file with sha, retry after 409, 401 handling, base64 for non-ASCII source, and the queue.

---

## 8. Premium features and activation (test mode only)

There is no payment code in this app. Premium is granted by a redeem code or by a signed call from another app. Build the full contract and the premium features now, but keep activation behind `premium-config.js` with `mode: "test"`. Nothing in test mode touches a live secret or real customers.

### Premium features

Each must change what the learner can do or know, not just unlock a badge.

| Feature | What it does | Value to the learner | Free tier |
| --- | --- | --- | --- |
| Auto-push and README board | Pushes every solve to the course repo without a click and regenerates a `README.md` with a progress table and badges | Daily contributions with zero effort, and a portfolio that explains itself | Manual push per lesson |
| Review queue | Spaced repetition (intervals 1, 3, 7, 16, 35 days) that resurfaces solved problems before they are forgotten | Retention, which is what interviews test | None |
| Streak freeze | Two freezes a month and an optional weekend pause that protect the streak | Keeps motivation through real life | None |
| Mock interview and timed exams | Random problems per track with a countdown, a score report and weak-spot summary | Practice under real pressure | Untimed practice only |
| Full hint ladder and walkthrough | Hint levels 3 and 4, plus a step-by-step solution walkthrough with complexity reasoning | Unblocks hard problems without copying | Hint levels 1 and 2 |
| Skill insights | Weak topics, time per problem, hint dependence, and a readiness score per track | Tells the learner what to study next | Basic progress page |
| Adaptive study plan | Daily plan from a target date and daily minutes, rebalanced when days are missed | Removes the planning decision | Fixed daily plan |
| Premium modules and capstones | Advanced levels, real-dataset projects, a security blue-team capstone, SQL query-plan labs | Depth that employers recognise | First modules of each track |
| Verified certificates | Public, verifiable certificate pages per completed track with a share link | Proof for CVs and LinkedIn | None |
| Lesson notes and cheat sheets | Private notes per lesson and a generated PDF cheat sheet per module | A personal reference | Notes on three lessons |

### Entitlement model

- Firestore `entitlements/{uid}`: `plan`, `status`, `source` (`code` or `partner`), `features[]`, `grantedAt`, `expiresAt`, `codeId` or `orderId`. Rules: owner may read; nobody may write from the client. Only Cloud Functions with the Admin SDK write it. Do not store premium flags on `users/{uid}`, which the owner can edit.
- `firebase/premium.js` exposes `getEntitlement()`, `can(feature)`, `requirePremium(feature)` and a 5-minute cache. `requirePremium` opens an upgrade sheet with a redeem field. Gate in the UI and in every function that returns premium data.
- Be honest in the code comments: client-side gating of static lesson files can be bypassed. For premium content that must stay protected, serve it from a Function or a Storage object that checks the entitlement.

### Redeem codes

- Format `ALGO-XXXX-XXXX-XXXX` using Crockford base32 with a check character, so typos are rejected before any request.
- Store only the SHA-256 hash: `redeemCodes/{hash}` with `plan`, `durationDays`, `maxUses`, `usedCount`, `expiresAt`, `batchId`, `status`. Callable function `redeemCode(code)` runs a transaction, rejects expired, exhausted or already-used-by-this-user codes, writes the entitlement and a `redemptions/{uid}_{hash}` record, and rate-limits to 5 attempts per hour per user.
- Admin panel (section 9) creates batches and exports the plain codes once, at creation.

### Partner activation endpoint

1. The user clicks "Activate my prep" in the other app. That app's server calls `POST /activatePremium` (an HTTPS Cloud Function) with JSON `{ externalUserId, email, plan, durationDays, orderId }`.
2. The request carries `X-Timestamp`, `X-Nonce` and `X-Signature = HMAC-SHA256(secret, timestamp + "." + nonce + "." + rawBody)`. Reject if the timestamp is older than 5 minutes, the nonce was seen in the last 10 minutes, or the signature fails a constant-time compare. The secret lives in Secret Manager, never in the repo.
3. The function stores a single-use activation token (32 random bytes, stored hashed, valid 15 minutes, idempotent per `orderId`) and returns `{ activationUrl: "https://<site>/premium.html?activate=<token>" }`. The other app redirects the user's browser there.
4. `premium.html` asks the user to sign in if needed, then calls the callable `claimActivation(token)`, which writes the entitlement and consumes the token. Show clear states: success, expired, already used, wrong account.

### Test mode and benchmarking

- `mode: "test"` points the client at the Firebase Emulator Suite and, in demo mode, grants a local entitlement labelled TEST with a visible banner. Seed 10 test codes in the emulator only.
- Put the pure logic (signature verification, code checksum, token expiry) in `functions/lib/activation.js` and unit-test it in Node: valid, tampered body, wrong secret, stale timestamp, replayed nonce, expired token, double claim.
- Add `scripts_bench_activation.mjs` that runs 10,000 signature verifications and 1,000 emulator redemptions and prints p50, p95 and error count. Target: verification p95 under 2 ms, redemption p95 under 300 ms on the emulator.
- Going live later means flipping the mode flag and setting the secret. No code change.

---

## 9. Admin panel

Add `admin.html` and `assets/js/pages/admin/*.js`, with a left navigation and these views.

### Access control

- Admin status is a Firebase Auth custom claim `admin: true` (and optional `role: "admin" | "editor" | "support"`), set by a one-off script `functions/scripts/grant-admin.js` run with the Admin SDK. Never a field on `users/{uid}`.
- The page checks the claim after `getIdTokenResult()` and shows a 403 view otherwise, but the real enforcement is server-side: every admin write goes through a callable Cloud Function that re-checks the claim, validates input and appends to `auditLogs`.
- Roles: `support` can view users and entitlements; `editor` can also manage content; `admin` can also manage premium, flags and roles.

### Views

| View | What I can do | Data source |
| --- | --- | --- |
| Overview | Signups, DAU/WAU/MAU, solves, average streak, premium count, GitHub-connected share, and onboarding-to-first-solve funnel, per track and per day | `stats/daily/{date}` counters written by Functions |
| Users | Search by username or email prefix, open a user, see progress, streak, track, entitlement and GitHub status, reset progress, disable account, grant/revoke premium with reason | Indexed queries, paginated 25 per page |
| Content | Create and edit tracks, topics, problems, hints, tests and reference solutions; draft/published; run reference solution against tests in browser before publishing; version history & rollback | `content/` collections, published into one versioned bundle |
| Premium | Create redeem-code batches, export plain codes once, revoke batch, view redemptions, view/edit entitlements, replay partner activation by `orderId` | `redeemCodes`, `redemptions`, `entitlements`, `activations` |
| Feature flags | Toggle premium test mode, new tracks, auto-push, review queue, maintenance banner, per-track visibility | `config/flags`, read once per session and cached |
| Moderation | See reported public profiles, hide a profile, free a username | `reports`, `usernames` |
| Audit log | Filter by actor, action and date | `auditLogs`, append-only |
| Health | Function error counts, failed GitHub pushes, sync queue failures reported by clients, current Firestore read/write estimates | `stats/health/{date}` |

Every list has pagination, a date filter, CSV export, loading and empty states, and works at 1024 px width and above. Destructive actions need a confirm dialog that repeats the user's username.

---

## 10. Database design and indexing

### Design rules

1. Read one document, not a collection. Keep `users/{uid}` as the summary.
2. Per-track counters: `users/{uid}.trackStats.{trackId} = { solved, byDifficulty, lastActiveAt, percent }`.
3. Pre-aggregate for admin (`stats/daily/{YYYY-MM-DD}` with `FieldValue.increment` and 10-doc sharding for hot counters).
4. Content as one cached bundle (`contentBundles/{version}` + `config/content.version` cached in IndexedDB).
5. Batch and debounce writes (cap flushes to 1 per 5 seconds, write heatmap once per flush).
6. Bound every query (`limit()`, `startAfter` cursors, never `offset`).
7. Avoid listeners where a `get` will do.
8. Cache config (`config/flags` and entitlement cached with TTL).
9. No unbounded arrays or maps (heatmap capped to last 400 days; older days move to `activity/{YYYY-MM}`).

### Collections and indexes

Create `firestore.indexes.json`, `docs/DATABASE.md`, `firebase/queries.js`, and `scripts_query_audit.mjs`.

| Collection | Query it serves | Index |
| --- | --- | --- |
| `users/{uid}/solved` | Recent solves: `where trackId ==`, `orderBy solvedAt desc` | Composite: `trackId asc, solvedAt desc` |
| `users/{uid}/solved` | Review queue: `where status == solved`, `nextReviewAt <= now`, `orderBy nextReviewAt asc` | Composite: `status asc, nextReviewAt asc` |
| `users` | Admin user search by `usernameLower` prefix | Single field on `usernameLower`; admin reads only |
| `users` | Admin filter by track & recent activity: `activeTrack ==`, `orderBy lastActiveDate desc` | Composite: `activeTrack asc, lastActiveDate desc` |
| `entitlements` | Expiring soon: `status == active`, `expiresAt <= date` | Composite: `status asc, expiresAt asc` |
| `redeemCodes` | Batch view: `batchId ==`, `orderBy createdAt desc` | Composite: `batchId asc, createdAt desc` |
| `redemptions` | Per code and per user history | Single fields on `codeId` and `uid` |
| `auditLogs` | Filter by actor/date or action/date | Composites: `actorUid asc + createdAt desc`; `action asc + createdAt desc` |
| `reports` | Open reports: `status == open`, `orderBy createdAt` | Composite: `status asc, createdAt asc` |
| `certificates` | Public verify by id | None |

---

## 11. Security, performance, testing and acceptance criteria

- Update `firestore.rules` for `entitlements`, `redeemCodes`, `redemptions`, `activations`, `nonces`, `rateLimits`, `auditLogs`, `stats`, `contentBundles`, `config`, strict `users/{uid}` validation, and public profile exposure.
- Escape every learner/admin supplied string rendered as HTML; sanitize admin content on save and render.
- Run web-track code in sandboxed iframe without `allow-same-origin`; run Pyodide and SQL in a Web Worker with 5s timeout + memory cap.
- Add strict CSP meta tag. Do not log tokens, codes, or signatures.
- Performance budget: < 200 KB first-load JS before lazy modules, no layout shift from header, lazy-load heavy runtimes, <= 2 Firestore reads on lesson open.
- Tests: `scripts_test.mjs`, interpreter tests, GitHub & activation unit tests, Firestore rules tests, `scripts_query_audit.mjs`, Playwright smoke tests per track, `node --check`, link checker.

---

## 12. Build order

1. **Foundation.** Extend `core/interpreter.js`, add `data/catalog.js` and track schema, `firestore.indexes.json` and `firebase/queries.js`. *(Done)*
2. **Learning flow.** Lesson stepper, sticky action bar, mode badges, Practice layout, Dashboard hero, Roadmap cards. *(In progress — `topic.html`/`topic.js`/`practice.html`/`practice.js` + `lesson-*.js` wired; CSS/dashboard/roadmap updates next)*
3. **Onboarding and tracks.** `onboarding.html`, `tracks.html`, track switcher, Python and Cybersecurity tracks.
4. **Visualizers.** Shared upgrades + `table`, `hash-pipeline`, `log`, and state-table engines.
5. **GitHub.** `integrations/github.js`, Settings card, completion-card push button, retry queue, tests.
6. **Heavier runtimes and tracks.** Pyodide worker (Data Science, AI/ML), sql.js (SQL), Web sandbox, Java.
7. **Premium, test mode.** `firebase/premium.js`, rules, redeem codes, `functions/`, `premium.html`, premium features.
8. **Admin panel and aggregation.** Custom claims, admin functions, audit log, `stats/daily`, content bundle cache, section 9 views.
9. **Hardening.** Rules tests, Playwright smoke tests, accessibility pass, performance budget, README.

