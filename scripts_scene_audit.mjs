import { STORY_BUILDERS } from "./assets/js/story-scenes.js";
import { PYTHON_LESSONS, PYTHON_TOPICS } from "./data/syllabus/python.js";

const MAX_SHARE = 0.15;

const topicById = new Map(PYTHON_TOPICS.map((t) => [t.id, t]));
const scenes = [];

for (const topic of PYTHON_TOPICS) {
  const lesson = PYTHON_LESSONS[topic.id];
  const list = lesson?.scenes || lesson?.watch?.scenes || [];
  list.forEach((scene, idx) => {
    const v = scene.visual || {};
    scenes.push({
      level: topic.level,
      topicId: topic.id,
      idx,
      subtopic: scene.subtopic || "",
      type: String(v.type || "unknown"),
      mode: v.mode ? String(v.mode) : "",
      visual: v,
    });
  });
}

const total = scenes.length;
const builderKeys = Object.keys(STORY_BUILDERS);
const countsByType = new Map();
const countsByMode = new Map();
const countsByLevel = new Map();

for (const key of builderKeys) countsByType.set(key, 0);

for (const s of scenes) {
  countsByType.set(s.type, (countsByType.get(s.type) || 0) + 1);
  if (s.mode) {
    const mk = `${s.type}:${s.mode}`;
    countsByMode.set(mk, (countsByMode.get(mk) || 0) + 1);
  }
  if (!countsByLevel.has(s.level)) countsByLevel.set(s.level, new Map());
  const lm = countsByLevel.get(s.level);
  const label = s.mode ? `${s.type}:${s.mode}` : s.type;
  lm.set(label, (lm.get(label) || 0) + 1);
}

console.log(`EXIOMATE Python Syllabus Scene Audit (${total} scenes, ${builderKeys.length} registered builders)`);
console.log("=".repeat(72));

const sortedTypes = [...countsByType.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
for (const [type, count] of sortedTypes) {
  const pct = total ? ((count / total) * 100).toFixed(1) : "0.0";
  const flag = count === 0 ? " [UNUSED]" : count / total > MAX_SHARE ? " [>15% CAP]" : "";
  console.log(`  ${type.padEnd(18)} ${String(count).padStart(4)}  (${pct.padStart(5)}%)${flag}`);
}

console.log("\nMode variants:");
for (const [mk, count] of [...countsByMode.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  console.log(`  ${mk.padEnd(28)} ${String(count).padStart(4)}`);
}

console.log("\nPer-level mix:");
for (const level of [...countsByLevel.keys()].sort((a, b) => a - b)) {
  const lm = countsByLevel.get(level);
  const summary = [...lm.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k}=${v}`)
    .join(", ");
  console.log(`  L${String(level).padStart(2, "0")}: ${summary}`);
}

const failures = [];

for (const key of builderKeys) {
  if ((countsByType.get(key) || 0) === 0) {
    failures.push(`Builder "${key}" has 0 uses in Python syllabus.`);
  }
}

const requiredModes = [
  "story-drawers:list",
  "story-drawers:dict",
  "story-lockers:clean",
  "story-filter:parse",
  "story-filter:comp",
];
for (const rm of requiredModes) {
  if ((countsByMode.get(rm) || 0) === 0) {
    failures.push(`Required mode variant "${rm}" has 0 uses in Python syllabus.`);
  }
}

for (const [type, count] of countsByType.entries()) {
  if (total > 0 && count / total > MAX_SHARE) {
    failures.push(
      `Visual type "${type}" appears in ${count}/${total} scenes (${((count / total) * 100).toFixed(1)}%), exceeding ${(MAX_SHARE * 100).toFixed(0)}% cap.`
    );
  }
}

function levelCount(level, predicate) {
  return scenes.filter((s) => s.level === level && predicate(s)).length;
}

if (levelCount(11, (s) => s.type === "story-drawers" && s.mode === "list") === 0) {
  failures.push("Level 11 (Lists) must use story-drawers mode: 'list'.");
}
if (levelCount(12, (s) => s.type === "story-venn") < 3) {
  failures.push("Level 12 (Tuples & Sets) must use story-venn for set operations.");
}
if (levelCount(12, (s) => s.type === "story-carton" && Boolean(s.visual.locked)) === 0) {
  failures.push("Level 12 (Tuples & Sets) must use story-carton with locked: true.");
}
const l13Total = levelCount(13, () => true);
const l13Drawers = levelCount(13, (s) => s.type === "story-drawers" && (s.mode === "dict" || !s.mode));
if (l13Drawers < Math.ceil(l13Total * 0.5)) {
  failures.push(`Level 13 (Dictionaries) should use story-drawers:dict dominantly (${l13Drawers}/${l13Total}).`);
}
if (levelCount(15, (s) => s.type === "story-dolls") === 0) {
  failures.push("Level 15 (Advanced Functions) must use story-dolls for recursion.");
}
if (levelCount(16, (s) => s.type === "story-net") === 0) {
  failures.push("Level 16 (Error Handling) must use story-net.");
}
if (levelCount(18, (s) => s.type === "story-filter" && s.mode === "comp") === 0) {
  failures.push("Level 18 (Comprehensions) must use story-filter mode: 'comp'.");
}
if (levelCount(19, (s) => s.type === "story-blueprint") === 0 || levelCount(19, (s) => s.type === "story-inherit") === 0) {
  failures.push("Level 19 (OOP) must use both story-blueprint and story-inherit.");
}

if (failures.length) {
  console.error("\nSCENE AUDIT FAILED:");
  for (const err of failures) console.error(`  - ${err}`);
  process.exit(1);
}

console.log("\nSCENE AUDIT PASSED cleanly.");
