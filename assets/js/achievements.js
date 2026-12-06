import { escapeHTML, icon } from "./utils.js";

export function computeAchievements({
  solvedCount = 0,
  longestStreak = 0,
  hardSolved = 0,
  mediumSolved = 0,
  independentSolves = 0,
  activeDays = 0,
} = {}) {
  return [
    {
      id: "first-step",
      title: "First step",
      caption: "Solve your first problem",
      icon: "spark",
      unlocked: solvedCount >= 1,
    },
    {
      id: "momentum",
      title: "Momentum",
      caption: "Solve 3 problems",
      icon: "flame",
      unlocked: solvedCount >= 3,
    },
    {
      id: "halfway",
      title: "Halfway",
      caption: "Solve 18 problems",
      icon: "target",
      unlocked: solvedCount >= 18,
    },
    {
      id: "week-streak",
      title: "Week streak",
      caption: "Practice 7 days in a row",
      icon: "calendar",
      unlocked: longestStreak >= 7,
    },
    {
      id: "medium-mode",
      title: "Step it up",
      caption: "Solve a medium problem",
      icon: "star",
      unlocked: mediumSolved >= 1,
    },
    {
      id: "hard-mode",
      title: "Hard mode",
      caption: "Solve a hard problem",
      icon: "trophy",
      unlocked: hardSolved >= 1,
    },
    {
      id: "independent",
      title: "Unaided",
      caption: "Solve 5 problems without hints",
      icon: "brain",
      unlocked: independentSolves >= 5,
    },
    {
      id: "steady",
      title: "Steady practice",
      caption: "Log activity on 7 different days",
      icon: "chart",
      unlocked: activeDays >= 7,
    },
  ];
}

export function achievementsMarkup(achievements = []) {
  return achievements
    .map(
      (achievement) => `
        <div class="achievement ${achievement.unlocked ? "" : "is-locked"}" title="${escapeHTML(achievement.caption)}">
          <span class="achievement-icon">${icon(achievement.unlocked ? achievement.icon : "lock", 16)}</span>
          <strong>${escapeHTML(achievement.title)}</strong>
          <span>${escapeHTML(achievement.caption)}</span>
        </div>`
    )
    .join("");
}
