# EXIOMATE

An interactive data structures and algorithms learning platform (**exiomate.syntaxsyndicate.co.in**). Read a concept, edit real code, watch the matching structure execute step by step, solve LeetCode-style problems with progressive Companion hints, and track progress on a public profile with a heatmap and streak.

Everything runs as static files. There is no custom backend: persistence uses Firebase Authentication and Cloud Firestore only, and the app deploys to GitHub Pages as-is.

## Features

- 16-level DSA roadmap from execution flow to advanced structures, with 36 problems and editable Python starter code.
- Study → Hands-on → Practice lesson flow with a persistent stepper and sticky action bar.
- Mobile-first responsive experience across all pages, including bottom navigation and a tabbed mobile practice workspace.
- Email/password and Google sign-in, with Google profile photos, password reset, and persistent sessions.
- JS-driven execution trace with play, pause, step forward/back, reset, and speed controls.
- Visualizers for arrays, linked lists, stacks, queues, searching, sorting, hashing, trees, heaps, graphs, recursion, DP, bit manipulation, and flow.
- Companion Mode with idle detection, four escalating hint layers, and ghost previews of the next operation.
- Dashboard with streak, roadmap progress, weekly activity, and a daily plan.
- Local-first progress tracking: optimistic UI, an offline write queue, debounced Firestore sync, and no lost sessions.
- Progress page with heatmap ranges, topic mastery, difficulty breakdown, accuracy, badges, and recent solves.
- Public read-only profile page (`profile.html?user=<username>` or `profile.html?u=<uid>`) public by default on new accounts (toggleable anytime in Settings).
- Settings for profile, username, privacy, Companion timing, password reset, sync, export, and reset.
- Automated SEO pipeline (`robots.txt`, `sitemap.xml`, Open Graph, Twitter cards, JSON-LD, and `.github/workflows/seo.yml`).
- Light and dark themes, with a system-preference option, driven entirely by CSS custom properties.

## Quick start (local demo mode)

When `firebase/firebase-config.js` still contains placeholder values, the app runs in local demo mode. Accounts, sessions, and progress are then stored in `localStorage`; no network or Firebase project is required.

ES modules cannot be loaded from `file://`, so serve the folder:

```bash
npx serve .
# or
python -m http.server 8000
```

Open the printed URL, create a demo account, and start at Level 1. Demo mode has no backend, so Google sign-in requires a configured Firebase project.

## Firebase setup

1. Create a project at <https://console.firebase.google.com>.
2. Enable **Authentication > Sign-in method > Email/Password** and **Google**. For Google, choose a support email and save. If the Google OAuth consent screen is still in testing mode, add your accounts as test users or publish the app.
3. Create a **Cloud Firestore** database in production mode.
4. Register a **Web app** in Project settings and copy the public config object.
5. Paste the values into `firebase/firebase-config.js`:

```js
export const firebaseConfig = {
  apiKey: "...",
  authDomain: "<project>.firebaseapp.com",
  projectId: "<project>",
  storageBucket: "<project>.appspot.com",
  messagingSenderId: "...",
  appId: "...",
};
```

- Publish the Firestore security rules from `firestore.rules` and indexes from `firestore.indexes.json`.
- Add your Pages / custom domain (`exiomate.syntaxsyndicate.co.in`) under **Authentication > Settings > Authorized domains**. Google sign-in uses the same domain allowlist; `localhost` is authorized by default for local development.

The config is intentionally public: access control lives in Firestore rules, not in hidden keys.

### Firestore security rules

The rules in `firestore.rules` enforce:

- A user can create, update, and delete only their own `users/{uid}` document and subcollections.
- Anyone, including signed-out visitors, may `get` a `users/{uid}` document and its `solved` subcollection only when `public == true`.
- The `activity` subcollection is always owner-only, even on public profiles.
- Vanity names in `usernames/{username}` are readable by anyone and writable only by their owner.

### Data model

```text
users/{uid}
  displayName, photoURL (Google avatar), username, bio, public, createdAt, updatedAt
  heatmap: { "YYYY-MM-DD": actions }
  totalSolved, solvedByDifficulty, currentStreak, longestStreak
  lastActiveDate, companionHints, lessonProgress

users/{uid}/solved/{problemId}
  problemId, topicId, title, difficulty, language, status
  attempts, bestRuntimeMs, hintsUsed, firstAttemptAt, firstSolvedAt, solvedAt, lastAttemptAt

users/{uid}/activity/{YYYY-MM}
  days: { "YYYY-MM-DD": actions }

usernames/{username}
  uid
```

Only the latest record per problem is kept in `solved/{problemId}`; `attempts` captures repeated submissions, and `status` distinguishes `attempted` from `solved`. The profile document's `heatmap` makes the calendar cheap to render.

## Local-first sync

- Every run, solve, hint, and profile edit updates in-memory state and `localStorage` immediately.
- Writes are queued and flushed to Firestore in batches after about 5 seconds, on tab hide, and on page hide.
- Queue entries are deduplicated per profile / problem / month and replayed on the next load so offline changes are never visually lost.
- `syncNow()` is exposed in Settings; the header shows a sync dot when a queue is pending.

## GitHub Pages deployment & SEO automation

1. Push to `main`. `CNAME` (`exiomate.syntaxsyndicate.co.in`) and `.nojekyll` keep custom-domain routing and underscore-prefixed assets working cleanly.
2. In GitHub, open **Settings > Pages** and deploy from the `main` branch root.
3. `.github/workflows/seo.yml` runs on pushes, PRs, and weekly schedules to validate HTML meta tags, canonicals, JSON-LD structured data, internal links, `robots.txt`, and `sitemap.xml` (automatically refreshing `sitemap.xml` on `main` when public pages change).

Public profile URLs follow the same root domain:

```text
https://exiomate.syntaxsyndicate.co.in/profile.html?u=<uid>
https://exiomate.syntaxsyndicate.co.in/profile.html?user=<username>
```

## Testing

The interpreter, static problem content, Firestore query audit, and SEO validator run in Node:

```bash
node scripts_test.mjs
node scripts_query_audit.mjs
node scripts_seo.mjs --check
```

To regenerate `sitemap.xml` and `robots.txt` after adding public HTML pages:

```bash
node scripts_seo.mjs --generate
```

For a quick syntax check of modified ES modules:

```bash
node --check assets/js/app.js
node --check assets/js/pages/practice.js
node --check assets/js/pages/topic.js
```

## Project structure

```text
exiomate/
  index.html                  landing page
  auth.html                   sign in / sign up / password reset
  dashboard.html              overview: streak, roadmap, heatmap, plan
  roadmap.html                16-level topic tree
  topic.html                  Study -> Hands-on -> Practice lesson stepper
  practice.html               problem workspace, tests, visualizer, Companion
  progress.html               heatmap history, mastery, badges
  profile.html                public / owner profile
  settings.html               profile, theme, privacy, account, data
  robots.txt                  crawler rules and sitemap pointer
  sitemap.xml                 auto-generated XML sitemap
  manifest.webmanifest        PWA / mobile home-screen web manifest
  .github/workflows/seo.yml   GitHub Actions SEO audit & sitemap workflow
  assets/css/                 base tokens, page styles, visualizer styles
  assets/images/              Open Graph & app icons
  assets/js/                  shared UI utilities, editor, heatmap, pages/
  core/                       execution trace, session, interpreter, history
  engines/                    one renderer per visualizer family
  companion/                  idle tracker, hint engine, preview renderer
  data/                       catalog, tracks, topics, problems, demos
  docs/                       build prompt & architecture docs
  firebase/                   public config, auth helpers, local-first store
  firestore.rules             security rules to publish in Firebase
  firestore.indexes.json      composite index definitions
```

## Notes

- Python execution is a browser-side interpreter that emits the universal event trace. Additional tracks and runtimes are tracked in `docs/MULTI_TRACK_BUILD_PROMPT.md`.
- Theme choice can be Light, Dark, or System; the effective theme is applied through `data-theme` on `<html>` (alongside dynamic `<meta name="theme-color">`).
- Demo mode can be forced on a configured build via `localStorage.setItem("algoverse:force-demo", "yes")`. Existing `algoverse:*` `localStorage` keys are preserved so returning learners never lose local progress.
