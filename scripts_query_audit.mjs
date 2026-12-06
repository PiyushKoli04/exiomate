import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { QUERIES, getCompositeIndexSpecs } from "./firebase/queries.js";

const root = fileURLToPath(new URL(".", import.meta.url));
const indexPath = join(root, "firestore.indexes.json");
const manifest = JSON.parse(readFileSync(indexPath, "utf8"));
const firebaseManifest = JSON.parse(readFileSync(join(root, "firebase.json"), "utf8"));
const specs = getCompositeIndexSpecs();
const failures = [];

if (firebaseManifest.firestore?.indexes !== "firestore.indexes.json") {
  failures.push("firebase.json must reference firestore.indexes.json");
}
if (firebaseManifest.firestore?.rules !== "firestore.rules" || !statSync(join(root, "firestore.rules"), { throwIfNoEntry: false })) {
  failures.push("firebase.json must reference an existing firestore.rules file");
}

const keyFor = (entry) =>
  `${entry.collectionGroup}:${entry.fields.map((field) => `${field.fieldPath}:${field.order}`).join(",")}`;

const expected = new Map(specs.map((spec) => [keyFor(spec), spec]));
for (const index of manifest.indexes || []) {
  const key = keyFor(index);
  if (!expected.has(key)) failures.push(`Index is not declared by any query: ${key}`);
  expected.delete(key);
}
for (const [key, spec] of expected) {
  failures.push(`Query is missing a composite index (${spec.id}): ${key}`);
}

for (const index of manifest.indexes || []) {
  if (String(index.collectionGroup || "").toLowerCase() === "ideas") {
    failures.push("Ideas collection must not have a composite index");
  }
}

const ignored = new Set([join(root, "firebase", "queries.js")]);
const scannedRoots = ["firebase", "assets/js", "companion", "core", "engines"];
const queryPattern = /\.(where|orderBy|limit|startAfter|startAt|endBefore|endAt)\s*\(/g;

function collectFiles(directory) {
  if (!statSync(directory, { throwIfNoEntry: false })) return [];
  const out = [];
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) out.push(...collectFiles(path));
    else if (/\.(m?js)$/.test(entry) && !ignored.has(path)) out.push(path);
  }
  return out;
}

for (const directory of scannedRoots) {
  for (const file of collectFiles(join(root, directory))) {
    const source = readFileSync(file, "utf8");
    if (queryPattern.test(source)) {
      failures.push(`Direct query modifier outside the registry: ${relative(root, file)}`);
    }
    queryPattern.lastIndex = 0;
  }
}

if (failures.length) {
  for (const failure of failures) console.log(`FAIL ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`Query audit: ${specs.length} composite indexes match ${Object.keys(QUERIES).length} declared queries`);
}
