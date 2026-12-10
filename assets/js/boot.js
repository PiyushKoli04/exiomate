(function () {
  var THEME_KEY = "algoverse:theme";
  var DEMO_KEY = "algoverse:demo-session";
  var AUTH_KEY = "algoverse:auth-cache";
  var STORE_PREFIX = "algoverse:store:";
  var TRACK_KEY = "algoverse:active-track";
  var APP_PAGES = {
    "dashboard.html": 1,
    "roadmap.html": 1,
    "topic.html": 1,
    "practice.html": 1,
    "progress.html": 1,
    "settings.html": 1,
    "tracks.html": 1,
    "onboarding.html": 1,
    "premium.html": 1,
  };

  function readJSON(key) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  // 1. Apply theme synchronously before first paint to prevent light/dark flash.
  try {
    var pref = localStorage.getItem(THEME_KEY) || "system";
    var isDark =
      pref === "dark" ||
      (pref !== "light" &&
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches);
    var effective = isDark ? "dark" : "light";
    document.documentElement.dataset.theme = effective;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", effective === "dark" ? "#0e0e10" : "#f7f7f8");
  } catch (_) {}

  // 2. Sync active track before page modules read localStorage at top level (Python rollout default).
  try {
    var activeTrack = localStorage.getItem(TRACK_KEY);
    if (activeTrack !== "python") {
      localStorage.setItem(TRACK_KEY, "python");
    }
  } catch (_) {}

  // 3. Mask static placeholder text on interactive app pages while modules hydrate (240ms max failsafe).
  try {
    var file = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (APP_PAGES[file]) {
      document.documentElement.classList.add("app-booting");
      window.setTimeout(function () {
        document.documentElement.classList.remove("app-booting");
      }, 240);
    }
  } catch (_) {}

  // 4. Remove any stale orphaned /sw.js service worker registration that could intercept fetches.
  try {
    if ("serviceWorker" in navigator && typeof navigator.serviceWorker.getRegistrations === "function") {
      navigator.serviceWorker.getRegistrations().then(function (regs) {
        for (var i = 0; i < regs.length; i += 1) {
          var reg = regs[i];
          var url =
            (reg.active && reg.active.scriptURL) ||
            (reg.installing && reg.installing.scriptURL) ||
            (reg.waiting && reg.waiting.scriptURL) ||
            "";
          if (url.slice(-6) === "/sw.js") {
            reg.unregister().catch(function () {});
          }
        }
      }).catch(function () {});
    }
  } catch (_) {}
})();

