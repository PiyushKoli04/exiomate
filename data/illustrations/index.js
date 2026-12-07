import arraysStrings from "./arrays-strings.js";
import linkedLists from "./linked-lists.js";
import pythonBasics from "./python-basics.js";
import pythonComprehensions from "./python-comprehensions.js";
import pythonFunctions from "./python-functions.js";
import pythonRecursion from "./python-recursion.js";
import pythonStrings from "./python-strings.js";
import searching from "./searching.js";
import sorting from "./sorting.js";
import stacksQueues from "./stacks-queues.js";

export const ILLUSTRATION_TEMPLATES = [
  "container",
  "address-arrow",
  "row-of-lockers",
  "tray-stack",
  "vending-machine",
];

const ILLUSTRATIONS = new Map([
  ["arrays-strings", arraysStrings],
  ["linked-lists", linkedLists],
  ["python-basics", pythonBasics],
  ["python-comprehensions", pythonComprehensions],
  ["python-functions", pythonFunctions],
  ["python-recursion", pythonRecursion],
  ["python-strings", pythonStrings],
  ["searching", searching],
  ["sorting", sorting],
  ["stacks-queues", stacksQueues],
]);

export function getIllustration(topicId) {
  return ILLUSTRATIONS.get(topicId) || null;
}

export function getIllustrationTopicIds() {
  return Array.from(ILLUSTRATIONS.keys());
}
