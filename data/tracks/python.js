import { examplesFrom, hints, makeStarter } from "../problems/_helpers.js";
import { prepareTrack } from "./_build.js";

export const PYTHON_TRACK_ID = "python";

const levels = [
  { id: 1, name: "Python Basics", color: "#3B82A0", description: "Variables, conditions and loops in real code." },
  { id: 2, name: "Strings", color: "#4E8FBF", description: "Text is a sequence — clean it deliberately." },
  { id: 3, name: "Lists & Dicts", color: "#2A9D8F", description: "The two containers you will use every day." },
  { id: 4, name: "Functions", color: "#57A773", description: "Name a behaviour once and reuse it safely." },
  { id: 5, name: "Comprehensions", color: "#8E7DBE", description: "Express a transformation in one readable line." },
  { id: 6, name: "Files & Text", color: "#B56576", description: "Parse real lines into useful data." },
  { id: 7, name: "Recursion", color: "#E08D3C", description: "Let a function trust a smaller version of itself." },
  { id: 8, name: "Mini Projects", color: "#E8591C", description: "Combine everything into something you can show." },
];

const topics = [
  {
    id: "python-basics",
    level: 1,
    title: "Variables, Conditions & Loops",
    tagline: "The smallest useful Python program.",
    engine: "flow",
    engineLabel: "Execution flow",
    minutes: 20,
    icon: "spark",
    summary:
      "Python programs are a sequence of small state changes. This module gives you the three tools that cover most beginner work: variables, conditions and loops.",
    explanation: [
      {
        title: "A variable is a name for a value",
        body:
          "`total = 0` creates a name that points at a value. Reassigning it replaces the value, not the name. Reading a variable never changes it; only assignment does. That distinction is the start of every trace you will read.",
      },
      {
        title: "Conditions choose one future",
        body:
          "An `if` statement evaluates a boolean expression. Python treats zero, empty strings and empty lists as false, and most other values as true. Branch deliberately: each branch should have an obvious purpose, and the final `else` should handle the case you forgot.",
      },
      {
        title: "Loops repeat a small step",
        body:
          "Use `for value in items` when you have a collection and `while condition` when the stopping point is computed. Every loop needs a reason to end. Accumulators — a running total, a counter, a list that grows — are how loops produce an answer.",
      },
    ],
    complexity: [
      { operation: "One assignment", cost: "O(1)" },
      { operation: "Loop over n items", cost: "O(n)" },
      { operation: "Nested loop", cost: "O(n²)" },
    ],
    keyPoints: [
      "Assignment changes state; reading does not.",
      "Every loop needs an exit condition.",
      "An accumulator turns repetition into a result.",
      "Prefer a clear loop over a clever one-liner at first.",
    ],
    demos: [
      {
        id: "countdown",
        title: "Countdown with a loop",
        note: "Watch the loop variable fall toward zero and the output list grow one item at a time.",
        code: `def countdown(n):
    out = []
    while n > 0:
        out.append(f"{n}...")
        n -= 1
    out.append("Lift off")
    return out

print(" | ".join(countdown(3)))`,
      },
    ],
    problems: ["py-sum-positive", "py-fizz-value"],
  },
  {
    id: "python-strings",
    level: 2,
    title: "Strings That Behave",
    tagline: "Clean, inspect and compare text.",
    engine: "array",
    engineLabel: "Character array",
    minutes: 25,
    icon: "code",
    summary:
      "Strings look simple until real input arrives. Learn to normalise case, inspect characters and compare from both ends without building a second copy.",
    explanation: [
      {
        title: "A string is an ordered sequence",
        body:
          "Each character has an index, so `text[0]` is the first character and `len(text)` is the length. Negative indices count from the end. Slicing returns a new string; it does not mutate the original.",
      },
      {
        title: "Normalise before comparing",
        body:
          "Most string bugs are case or whitespace bugs. Call `.lower()`, `.strip()` or filter to alphanumeric characters before comparing. Do this once, name the cleaned value, and keep the rest of the function simple.",
      },
      {
        title: "Two pointers work on text too",
        body:
          "A palindrome check compares the first and last character, then moves inward. That is O(n) time and O(1) extra space. Reversing the whole string also works, but costs memory.",
      },
    ],
    complexity: [
      { operation: "Read one character", cost: "O(1)" },
      { operation: "Scan all characters", cost: "O(n)" },
      { operation: "Join n strings", cost: "O(n)" },
    ],
    keyPoints: [
      "Strings are immutable in Python.",
      "Normalise case before comparing.",
      "Two pointers avoid an extra copy.",
      "Name cleaned values so intent stays visible.",
    ],
    demos: [
      {
        id: "normalise-name",
        title: "Normalise a name",
        note: "Split, clean and join. Each step produces a new string instead of editing the old one.",
        code: `def normalise_name(name):
    parts = name.strip().split()
    cleaned = []
    for part in parts:
        cleaned.append(part.capitalize())
    return " ".join(cleaned)

print(normalise_name("  ada   LOVELACE  "))`,
      },
    ],
    problems: ["py-count-vowels", "py-is-palindrome"],
  },
  {
    id: "python-lists-dicts",
    level: 3,
    title: "Lists & Dictionaries",
    tagline: "Ordered sequences and named lookups.",
    engine: "hash",
    engineLabel: "Dictionary table",
    minutes: 28,
    icon: "array",
    summary:
      "Lists keep order; dictionaries connect a key to a value. Most practical Python code is a loop over one container that fills the other.",
    explanation: [
      {
        title: "Lists are for order",
        body:
          "Append adds to the end in O(1). Searching by value is O(n). Indexing is O(1). If order matters — a queue of steps, a history of results — a list is the right shape.",
      },
      {
        title: "Dictionaries are for lookup",
        body:
          "A dictionary answers 'what is the value for this key?' without scanning every entry. Use `counts.get(word, 0) + 1` to avoid a missing-key error. Keys must be hashable; strings and numbers are.",
      },
      {
        title: "Combine them deliberately",
        body:
          "Seen-set deduplication keeps the first occurrence while staying O(n): check the dictionary, then record the value. If you find yourself scanning a list for every new item, you probably want a dictionary.",
      },
    ],
    complexity: [
      { operation: "Append to list", cost: "O(1)" },
      { operation: "Dict lookup", cost: "O(1) average" },
      { operation: "Scan a list by value", cost: "O(n)" },
    ],
    keyPoints: [
      "Use a dictionary for membership and counting.",
      "Preserve order with a list plus a seen dictionary.",
      "`get(key, default)` removes missing-key bugs.",
      "Choose the container that makes the common operation cheap.",
    ],
    demos: [
      {
        id: "word-counts",
        title: "Count words with a dictionary",
        note: "Each loop iteration either creates a key or increments it. The table fills up from left to right.",
        code: `def word_counts(words):
    counts = {}
    for word in words:
        counts[word] = counts.get(word, 0) + 1
    return counts

print(word_counts(["to", "be", "or", "not", "to", "be"]))`,
      },
    ],
    problems: ["py-word-frequency", "py-dedupe"],
  },
  {
    id: "python-functions",
    level: 4,
    title: "Functions With One Job",
    tagline: "Name behaviour, test it, reuse it.",
    engine: "flow",
    engineLabel: "Execution flow",
    minutes: 22,
    icon: "spark",
    summary:
      "A function turns a repeated idea into a named unit. Small functions are easier to trace, easier to test and easier to change without breaking something far away.",
    explanation: [
      {
        title: "Inputs in, result out",
        body:
          "Parameters are local names. The function reads them, computes, and returns one value. Side effects — printing, writing files, changing a global — make a function harder to test, so keep them at the edges.",
      },
      {
        title: "Early returns flatten logic",
        body:
          "Guard the invalid cases first, then handle the normal path. `if score >= 90: return 'A'` is easier to read than a tower of else blocks, and each branch becomes independently testable.",
      },
      {
        title: "Boundaries deserve names",
        body:
          "Thresholds such as 90, 80 and 70 are easier to discuss when they live in one function. Callers should not need to duplicate the rule. That is the whole point of extracting the function.",
      },
    ],
    complexity: [
      { operation: "Function call", cost: "O(1) plus body" },
      { operation: "Branching", cost: "O(1)" },
      { operation: "Repeated code", cost: "Risk grows" },
    ],
    keyPoints: [
      "Return values instead of printing inside logic.",
      "Use early returns for invalid inputs.",
      "Give a rule one home.",
      "Small functions are testable units.",
    ],
    demos: [
      {
        id: "grade-bands",
        title: "One rule, four branches",
        note: "The first matching branch wins. Place the strictest condition first.",
        code: `def grade_for(score):
    if score >= 90:
        return "A"
    if score >= 80:
        return "B"
    if score >= 70:
        return "C"
    return "F"

for score in [95, 84, 71, 60]:
    print(f"{score} -> {grade_for(score)}")`,
      },
    ],
    problems: ["py-grade-for", "py-apply-discount"],
  },
  {
    id: "python-comprehensions",
    level: 5,
    title: "Comprehensions",
    tagline: "One readable transformation per line.",
    engine: "array",
    engineLabel: "Result array",
    minutes: 24,
    icon: "chart",
    summary:
      "A list comprehension builds a new list by describing the output: expression, loop, optional filter. It is not a contest to fit everything on one line — it is a way to remove boilerplate from a simple transform.",
    explanation: [
      {
        title: "Read it as 'for each … produce …'",
        body:
          "`[x * x for x in values]` reads: for each x in values, produce x * x. The loop is still there; the boilerplate of an empty list and append call is not. When the expression needs more than a small phrase, use a regular loop.",
      },
      {
        title: "Filters narrow the input",
        body:
          "`[x for x in values if x > 0]` keeps only matching items. The filter runs before the expression. Multiple conditions are joined with `and`; readability drops when conditions get long.",
      },
      {
        title: "Dicts and sets have their own form",
        body:
          "`{key: value for item in items}` builds a dictionary, and `{x % 3 for x in values}` builds a set. Reach for these when the result shape is already obvious. They all create a new container; none mutate the input.",
      },
    ],
    complexity: [
      { operation: "One comprehension pass", cost: "O(n)" },
      { operation: "Nested comprehension", cost: "O(n × m)" },
      { operation: "Filtered comprehension", cost: "O(n)" },
    ],
    keyPoints: [
      "Comprehensions create a new container.",
      "Filter first, transform second.",
      "Nested loops multiply the work.",
      "If it needs a comment to explain the syntax, use a loop.",
    ],
    demos: [
      {
        id: "even-squares",
        title: "Filter, then transform",
        note: "Only even values reach the squaring expression. The result keeps input order.",
        code: `def even_squares(values):
    return [value * value for value in values if value % 2 == 0]

print(even_squares([1, 2, 3, 4, 5, 6]))`,
      },
    ],
    problems: ["py-squares-of-evens"],
  },
  {
    id: "python-files-text",
    level: 6,
    title: "Files, Lines & Config",
    tagline: "Turn messy text into a dictionary you can trust.",
    engine: "flow",
    engineLabel: "Text pipeline",
    minutes: 26,
    icon: "list",
    summary:
      "Real data arrives as text: configuration files, logs, exported rows. The skill is to skip what you do not need, split each line once, and keep a predictable result shape.",
    explanation: [
      {
        title: "Iterate line by line",
        body:
          "Text such as `a=1\nb=2` splits naturally on newline. Skip blank lines and comments before parsing, otherwise every downstream consumer needs the same guard. A small `continue` is cheaper than a clever filter.",
      },
      {
        title: "Partition is safer than index maths",
        body:
          "`line.partition('=')` returns three pieces: before, separator, after. If the separator is missing, the last piece is empty and the separator is empty too. That makes the invalid case explicit without a second search.",
      },
      {
        title: "Return a predictable shape",
        body:
          "A dictionary for named values and a list for ordered rows are the two default shapes. Always return the same kind of object for the same function, even when the input is empty.",
      },
    ],
    complexity: [
      { operation: "Split one line", cost: "O(line length)" },
      { operation: "Parse all lines", cost: "O(total text)" },
      { operation: "Lookup after parsing", cost: "O(1)" },
    ],
    keyPoints: [
      "Skip blanks and comments before parsing.",
      "Partition handles a missing separator explicitly.",
      "Return the same container shape for empty input.",
      "Keep parsing separate from presentation.",
    ],
    demos: [
      {
        id: "parse-config",
        title: "Parse key=value lines",
        note: "Comments and blank lines disappear; valid pairs become dictionary entries.",
        code: `def parse_config(text):
    config = {}
    for line in text.split("\\n"):
        if not line.strip() or line.strip().startswith("#"):
            continue
        key, sep, value = line.partition("=")
        if not sep:
            continue
        config[key.strip()] = value.strip()
    return config

text = "# local settings\\nmode=defensive\\nretries=3\\nmalformed"
print(parse_config(text))`,
      },
    ],
    problems: ["py-parse-config"],
  },
  {
    id: "python-recursion",
    level: 7,
    title: "Recursion You Can Trace",
    tagline: "A base case, a smaller call, a result.",
    engine: "recursion",
    engineLabel: "Call stack",
    minutes: 26,
    icon: "recursion",
    summary:
      "Recursion is not magic: a function calls a smaller version of its own problem and trusts that result. Watch the call stack grow and unwind, and always prove that the input shrinks.",
    explanation: [
      {
        title: "Every recursion needs a base case",
        body:
          "The base case returns without calling itself. Without it, the stack grows forever. Test it first and make it obvious — usually the smallest valid input.",
      },
      {
        title: "Shrink the problem on purpose",
        body:
          "`sum_digits(n)` calls itself with `n // 10`, which removes one digit. The progress does not have to be dramatic, but it must be measurable and unavoidable.",
      },
      {
        title: "Trust the smaller call",
        body:
          "When you write `n % 10 + sum_digits(n // 10)`, assume the smaller call is correct. Then check whether combining one digit with that answer solves the whole input. That is the induction step.",
      },
    ],
    complexity: [
      { operation: "One recursive call", cost: "O(1) plus child" },
      { operation: "Digits in n", cost: "O(log n)" },
      { operation: "Naive Fibonacci", cost: "O(2ⁿ)" },
    ],
    keyPoints: [
      "Base case first; smaller call second.",
      "Every call must move toward the base case.",
      "Trace the stack instead of guessing.",
      "Recursion has call-stack space cost.",
    ],
    demos: [
      {
        id: "factorial-stack",
        title: "Build and unwind the stack",
        note: "The stack grows until it reaches the base case, then multiplies on the way back up.",
        code: `def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

print(factorial(5))`,
      },
    ],
    problems: ["py-sum-digits"],
  },
  {
    id: "python-mini-projects",
    level: 8,
    title: "Mini Project: The Grade Report",
    tagline: "Combine functions, dictionaries and formatting.",
    engine: "hash",
    engineLabel: "Report table",
    minutes: 35,
    icon: "award",
    summary:
      "This capstone combines everything: iterate a dictionary of students, compute averages, sort deliberately, and format a report that a reader can scan.",
    explanation: [
      {
        title: "Compute first, format last",
        body:
          "Keep numeric rows as tuples while sorting. Formatting too early forces you to parse strings again when the sort order changes. A separate presentation loop is easier to adjust.",
      },
      {
        title: "Make tie-breaks explicit",
        body:
          "Sort by average descending, then by name ascending. That choice is part of the product: a reader expects predictable order, and a test can pin it down.",
      },
      {
        title: "Small functions compose",
        body:
          "Average, sort key and line formatting could each be their own function. The capstone keeps one entry point so you can see the whole pipeline, but each step stays named and testable.",
      },
    ],
    complexity: [
      { operation: "Average one student", cost: "O(scores)" },
      { operation: "Sort students", cost: "O(n log n)" },
      { operation: "Format report", cost: "O(n)" },
    ],
    keyPoints: [
      "Keep numbers until sorting is done.",
      "Make tie-breaks deterministic.",
      "Formatting is a separate concern.",
      "A capstone is a pipeline, not a single clever line.",
    ],
    demos: [
      {
        id: "grade-report",
        title: "Build a sorted report",
        note: "Averages are computed, rows are sorted with an explicit tie-break, then formatted with f-strings.",
        code: `def build_report(scores):
    rows = []
    for name, values in scores.items():
        average = sum(values) / len(values)
        rows.append((name, average))
    rows.sort(key=lambda row: (-row[1], row[0]))
    report = []
    for name, average in rows:
        report.append(f"{name}: {average:.1f}")
    return report

print(build_report({"Ada": [90, 94], "Grace": [88, 91], "Alan": [70, 80]}))`,
      },
    ],
    problems: ["py-build-report"],
  },
];

const problems = [
  {
    id: "py-sum-positive",
    topicId: "python-basics",
    title: "Sum the Positive Numbers",
    difficulty: "easy",
    estimatedMinutes: 12,
    tags: ["loops", "accumulator", "conditions"],
    prompt: [
      "Given a list of integers, return the sum of every positive value. Zero and negative numbers do not contribute.",
      "This is the classic accumulator: one variable, one loop, one condition.",
    ],
    constraints: ["0 ≤ nums.length ≤ 10,000", "−10,000 ≤ nums[i] ≤ 10,000"],
    functionName: "sum_positive",
    starter: makeStarter("sum_positive", ["nums"], ["# Start at zero and add only positive values."]),
    tests: [
      { args: [[1, -2, 3]], expected: 4 },
      { args: [[]], expected: 0 },
      { args: [[-1, -2]], expected: 0 },
      { args: [[5, 5, 0]], expected: 10 },
    ],
    examples: examplesFrom([
      { args: [[1, -2, 3]], expected: 4 },
      { args: [[]], expected: 0 },
    ]),
    hints: hints(
      "Start with a total of zero. Not every value should be added.",
      "Loop once and use an if to include only values greater than zero. This is O(n).",
      "total = 0\nfor value in nums:\n    if value > 0:\n        total += value\nreturn total",
      "total = 0\nfor value in nums:\n    if value > 0:\n        total += value\nreturn total"
    ),
    solution: `def sum_positive(nums):
    total = 0
    for value in nums:
        if value > 0:
            total = total + value
    return total`,
    visual: { engine: "flow", primary: "total", ghostLabel: "Add only positive values" },
  },
  {
    id: "py-fizz-value",
    topicId: "python-basics",
    title: "FizzBuzz Value",
    difficulty: "easy",
    estimatedMinutes: 14,
    tags: ["conditions", "modulo", "strings"],
    prompt: [
      "Return the FizzBuzz word for a single integer: <code>FizzBuzz</code> for multiples of 15, <code>Fizz</code> for multiples of 3, <code>Buzz</code> for multiples of 5, and the number as a string otherwise.",
      "Order matters: the most specific condition must be checked first.",
    ],
    constraints: ["1 ≤ n ≤ 1,000,000"],
    functionName: "fizz_value",
    starter: makeStarter("fizz_value", ["n"], ["# Check 15 before 3 or 5."]),
    tests: [
      { args: [3], expected: "Fizz" },
      { args: [5], expected: "Buzz" },
      { args: [15], expected: "FizzBuzz" },
      { args: [7], expected: "7" },
    ],
    examples: examplesFrom([
      { args: [15], expected: "FizzBuzz" },
      { args: [7], expected: "7" },
    ]),
    hints: hints(
      "A number divisible by both 3 and 5 needs one combined branch.",
      "Check modulo 15 first, then 3, then 5. Return early so later branches cannot run.",
      "if n % 15 == 0: return 'FizzBuzz'\nif n % 3 == 0: return 'Fizz'\nif n % 5 == 0: return 'Buzz'\nreturn str(n)",
      "if n % 15 == 0:\n    return \"FizzBuzz\"\nif n % 3 == 0:\n    return \"Fizz\""
    ),
    solution: `def fizz_value(n):
    if n % 15 == 0:
        return "FizzBuzz"
    if n % 3 == 0:
        return "Fizz"
    if n % 5 == 0:
        return "Buzz"
    return str(n)`,
    visual: { engine: "flow", primary: "n", ghostLabel: "Check the most specific condition first" },
  },
  {
    id: "py-count-vowels",
    topicId: "python-strings",
    title: "Count the Vowels",
    difficulty: "easy",
    estimatedMinutes: 12,
    tags: ["strings", "loops", "counting"],
    prompt: [
      "Return how many vowels appear in <code>text</code>. Treat uppercase and lowercase letters as the same vowel.",
      "Only the five standard vowels count: a, e, i, o and u.",
    ],
    constraints: ["0 ≤ text.length ≤ 100,000", "text contains letters and spaces"],
    functionName: "count_vowels",
    starter: makeStarter("count_vowels", ["text"], ["# Normalise case once, then inspect each character."]),
    tests: [
      { args: ["hello"], expected: 2 },
      { args: ["AEIOU"], expected: 5 },
      { args: [""], expected: 0 },
      { args: ["rhythm"], expected: 0 },
    ],
    examples: examplesFrom([
      { args: ["hello"], expected: 2 },
      { args: ["rhythm"], expected: 0 },
    ]),
    hints: hints(
      "You only need to compare each character against a small set.",
      "Lowercase the whole string once before the loop. Membership in a string is O(1) for five vowels.",
      "count = 0\nfor ch in text.lower():\n    if ch in 'aeiou':\n        count += 1\nreturn count",
      "for ch in text.lower():\n    if ch in \"aeiou\":\n        count = count + 1"
    ),
    solution: `def count_vowels(text):
    count = 0
    for ch in text.lower():
        if ch in "aeiou":
            count = count + 1
    return count`,
    visual: { engine: "array", primary: "text", initial: ["h", "e", "l", "l", "o"], ghostLabel: "Inspect each character" },
  },
  {
    id: "py-is-palindrome",
    topicId: "python-strings",
    title: "Palindrome Check",
    difficulty: "easy",
    estimatedMinutes: 16,
    tags: ["strings", "two-pointers"],
    prompt: [
      "Return true when <code>text</code> reads the same forwards and backwards, ignoring case, spaces and punctuation.",
      "Compare from both ends so you do not need to build a reversed copy.",
    ],
    constraints: ["0 ≤ text.length ≤ 100,000"],
    functionName: "is_palindrome",
    starter: makeStarter("is_palindrome", ["text"], ["# Build a clean lowercase string, then compare inward."]),
    tests: [
      { args: ["Racecar"], expected: true },
      { args: ["hello"], expected: false },
      { args: ["A man a plan a canal Panama"], expected: true },
      { args: [""], expected: true },
    ],
    examples: examplesFrom([
      { args: ["Racecar"], expected: true },
      { args: ["hello"], expected: false },
    ]),
    hints: hints(
      "Punctuation and spaces should not affect the answer.",
      "Keep only alphanumeric characters, lowercase them, then use two pointers.",
      "clean = ''.join(ch.lower() for ch in text if ch.isalnum())\nleft = 0\nright = len(clean) - 1\nwhile left < right:\n    if clean[left] != clean[right]: return False\n    left += 1\n    right -= 1\nreturn True",
      "while left < right:\n    if clean[left] != clean[right]:\n        return False\n    left += 1\n    right -= 1"
    ),
    solution: `def is_palindrome(text):
    clean = ""
    for ch in text:
        if ch.isalnum():
            clean = clean + ch.lower()
    left = 0
    right = len(clean) - 1
    while left < right:
        if clean[left] != clean[right]:
            return False
        left += 1
        right -= 1
    return True`,
    visual: { engine: "array", primary: "clean", initial: ["r", "a", "c", "e", "c", "a", "r"], ghostLabel: "Move both pointers inward" },
  },
  {
    id: "py-word-frequency",
    topicId: "python-lists-dicts",
    title: "Word Frequency",
    difficulty: "easy",
    estimatedMinutes: 14,
    tags: ["dict", "counting"],
    prompt: [
      "Given a list of words, return a dictionary mapping each word to how many times it appears.",
      "Use the dictionary as both the result and the running state.",
    ],
    constraints: ["0 ≤ words.length ≤ 100,000", "Each word is a non-empty string"],
    functionName: "word_frequency",
    starter: makeStarter("word_frequency", ["words"], ["# Use dict.get(key, 0) to handle the first occurrence."]),
    tests: [
      { args: [["a", "b", "a"]], expected: { a: 2, b: 1 } },
      { args: [[]], expected: {} },
      { args: [["go"]], expected: { go: 1 } },
    ],
    examples: examplesFrom([
      { args: [["a", "b", "a"]], expected: { a: 2, b: 1 } },
    ]),
    hints: hints(
      "You need to remember how many times each word has appeared so far.",
      "A dictionary gives O(1) average updates. `get(word, 0)` supplies a default for a new word.",
      "counts = {}\nfor word in words:\n    counts[word] = counts.get(word, 0) + 1\nreturn counts",
      "counts[word] = counts.get(word, 0) + 1"
    ),
    solution: `def word_frequency(words):
    counts = {}
    for word in words:
        counts[word] = counts.get(word, 0) + 1
    return counts`,
    visual: { engine: "hash", primary: "counts", ghostLabel: "Increment the current word's count" },
  },
  {
    id: "py-dedupe",
    topicId: "python-lists-dicts",
    title: "Dedupe in Order",
    difficulty: "medium",
    estimatedMinutes: 18,
    tags: ["lists", "dict", "seen-set"],
    prompt: [
      "Return a new list containing each value once, keeping the order of first appearance.",
      "Do not sort the result. The input order is part of the contract.",
    ],
    constraints: ["0 ≤ nums.length ≤ 100,000"],
    functionName: "dedupe",
    starter: makeStarter("dedupe", ["nums"], ["# Track what you have already output."]),
    tests: [
      { args: [[3, 1, 3, 2, 1]], expected: [3, 1, 2] },
      { args: [[]], expected: [] },
      { args: [[7, 7, 7]], expected: [7] },
      { args: [[1, 2, 3]], expected: [1, 2, 3] },
    ],
    examples: examplesFrom([
      { args: [[3, 1, 3, 2, 1]], expected: [3, 1, 2] },
    ]),
    hints: hints(
      "Checking whether the output already contains a value would make the loop quadratic.",
      "Keep a dictionary of seen values and a list of results. Check the dictionary before appending.",
      "seen = {}\nout = []\nfor value in nums:\n    if value not in seen:\n        seen[value] = True\n        out.append(value)\nreturn out",
      "if value not in seen:\n    seen[value] = True\n    out.append(value)"
    ),
    solution: `def dedupe(nums):
    seen = {}
    out = []
    for value in nums:
        if value not in seen:
            seen[value] = True
            out.append(value)
    return out`,
    visual: { engine: "array", primary: "out", initial: [3, 1, 3, 2, 1], ghostLabel: "Append only the first occurrence" },
  },
  {
    id: "py-grade-for",
    topicId: "python-functions",
    title: "Grade Bands",
    difficulty: "easy",
    estimatedMinutes: 10,
    tags: ["functions", "conditions"],
    prompt: [
      "Return <code>A</code> for scores at least 90, <code>B</code> for at least 80, <code>C</code> for at least 70, and <code>F</code> otherwise.",
      "Use early returns so each boundary appears exactly once.",
    ],
    constraints: ["0 ≤ score ≤ 100"],
    functionName: "grade_for",
    starter: makeStarter("grade_for", ["score"], ["# Test the highest band first."]),
    tests: [
      { args: [95], expected: "A" },
      { args: [80], expected: "B" },
      { args: [69], expected: "F" },
      { args: [70], expected: "C" },
    ],
    hints: hints(
      "The first matching rule wins, so start from the highest score.",
      "Four independent conditions are enough. No nested if is required.",
      "if score >= 90: return 'A'\nif score >= 80: return 'B'\nif score >= 70: return 'C'\nreturn 'F'",
      "if score >= 90:\n    return \"A\""
    ),
    solution: `def grade_for(score):
    if score >= 90:
        return "A"
    if score >= 80:
        return "B"
    if score >= 70:
        return "C"
    return "F"`,
    visual: { engine: "flow", primary: "score", ghostLabel: "First matching band wins" },
  },
  {
    id: "py-apply-discount",
    topicId: "python-functions",
    title: "Apply a Discount",
    difficulty: "easy",
    estimatedMinutes: 12,
    tags: ["functions", "math"],
    prompt: [
      "Return the price after a percentage discount. A 10% discount on 200 returns 180.",
      "The result is a number, not a formatted string. Formatting belongs to the caller.",
    ],
    constraints: ["0 ≤ price ≤ 1,000,000", "0 ≤ percent ≤ 100"],
    functionName: "apply_discount",
    starter: makeStarter("apply_discount", ["price", "percent"], ["# Keep the calculation symbolic until the return."]),
    tests: [
      { args: [200, 10], expected: 180 },
      { args: [50, 50], expected: 25 },
      { args: [0, 90], expected: 0 },
      { args: [100, 0], expected: 100 },
    ],
    hints: hints(
      "A discount removes part of the price. The remaining fraction is 100 minus the percent.",
      "Compute the remaining fraction first, then multiply. This avoids subtracting two approximations.",
      "remaining = (100 - percent) / 100\nreturn price * remaining",
      "return price * (100 - percent) / 100"
    ),
    solution: `def apply_discount(price, percent):
    remaining = (100 - percent) / 100
    return price * remaining`,
    visual: { engine: "flow", primary: "price", ghostLabel: "Multiply by the remaining fraction" },
  },
  {
    id: "py-squares-of-evens",
    topicId: "python-comprehensions",
    title: "Squares of Evens",
    difficulty: "easy",
    estimatedMinutes: 10,
    tags: ["comprehensions", "lists"],
    prompt: [
      "Return a new list with the square of every even number in the input. Odd numbers are skipped.",
      "Preserve the original order and do not mutate the input list.",
    ],
    constraints: ["0 ≤ nums.length ≤ 100,000"],
    functionName: "squares_of_evens",
    starter: makeStarter("squares_of_evens", ["nums"], ["# One comprehension: loop, filter, expression."]),
    tests: [
      { args: [[1, 2, 3, 4]], expected: [4, 16] },
      { args: [[]], expected: [] },
      { args: [[1, 3, 5]], expected: [] },
      { args: [[6, 8]], expected: [36, 64] },
    ],
    hints: hints(
      "You need to keep some values and transform the rest.",
      "The filter `value % 2 == 0` runs before the expression `value * value`.",
      "return [value * value for value in nums if value % 2 == 0]",
      "return [value * value for value in nums if value % 2 == 0]"
    ),
    solution: `def squares_of_evens(nums):
    return [value * value for value in nums if value % 2 == 0]`,
    visual: { engine: "array", primary: "result", initial: [1, 2, 3, 4], ghostLabel: "Build a new result list" },
  },
  {
    id: "py-parse-config",
    topicId: "python-files-text",
    title: "Parse a Config File",
    difficulty: "medium",
    estimatedMinutes: 20,
    tags: ["strings", "dict", "parsing"],
    prompt: [
      "Given text with one <code>key=value</code> pair per line, return a dictionary of the pairs.",
      "Ignore blank lines, lines starting with <code>#</code>, and lines without an equals sign. Trim spaces around keys and values.",
    ],
    constraints: ["0 ≤ text.length ≤ 100,000"],
    functionName: "parse_config",
    starter: makeStarter("parse_config", ["text"], ["# Skip early, then partition on the first '='."]),
    tests: [
      { args: ["mode=defensive\nretries=3"], expected: { mode: "defensive", retries: "3" } },
      { args: [""], expected: {} },
      { args: ["# note\na = 1\nbroken"], expected: { a: "1" } },
    ],
    hints: hints(
      "Some lines are not data. Remove them before trying to parse.",
      "`line.partition('=')` tells you whether an equals sign was present via the separator piece.",
      "for line in text.split('\\n'):\n    if not line.strip() or line.strip().startswith('#'): continue\n    key, sep, value = line.partition('=')\n    if not sep: continue\n    config[key.strip()] = value.strip()",
      "key, sep, value = line.partition(\"=\")\nif not sep:\n    continue\nconfig[key.strip()] = value.strip()"
    ),
    solution: `def parse_config(text):
    config = {}
    for line in text.split("\\n"):
        if not line.strip() or line.strip().startswith("#"):
            continue
        key, sep, value = line.partition("=")
        if not sep:
            continue
        config[key.strip()] = value.strip()
    return config`,
    visual: { engine: "flow", primary: "config", ghostLabel: "Partition each data line" },
  },
  {
    id: "py-sum-digits",
    topicId: "python-recursion",
    title: "Sum the Digits",
    difficulty: "medium",
    estimatedMinutes: 18,
    tags: ["recursion", "math"],
    prompt: [
      "Return the sum of the decimal digits of an integer, using recursion.",
      "Take the last digit with <code>% 10</code> and shrink the number with <code>// 10</code>.",
    ],
    constraints: ["−10,000,000 ≤ n ≤ 10,000,000"],
    functionName: "sum_digits",
    starter: makeStarter("sum_digits", ["n"], ["# The base case is a single digit."]),
    tests: [
      { args: [123], expected: 6 },
      { args: [0], expected: 0 },
      { args: [99], expected: 18 },
      { args: [-45], expected: 9 },
    ],
    hints: hints(
      "A one-digit number is already its own digit sum.",
      "Remove the last digit by dividing with `// 10`. Add the removed digit to the recursive result.",
      "n = abs(n)\nif n < 10: return n\nreturn n % 10 + sum_digits(n // 10)",
      "if n < 10:\n    return n\nreturn n % 10 + sum_digits(n // 10)"
    ),
    solution: `def sum_digits(n):
    n = abs(n)
    if n < 10:
        return n
    return n % 10 + sum_digits(n // 10)`,
    visual: { engine: "recursion", primary: "n", ghostLabel: "Shrink n by one digit" },
  },
  {
    id: "py-build-report",
    topicId: "python-mini-projects",
    title: "Capstone: Build a Grade Report",
    difficulty: "medium",
    estimatedMinutes: 28,
    tags: ["dict", "sorting", "f-strings", "project"],
    prompt: [
      "Given a dictionary mapping student names to score lists, return a list of formatted lines.",
      "Each line looks like <code>Ada: 92.0</code>. Sort by average descending, then by name ascending. Format averages with one decimal place.",
    ],
    constraints: ["0 ≤ students ≤ 1,000", "Each score is between 0 and 100", "No student has an empty score list"],
    functionName: "build_report",
    starter: makeStarter("build_report", ["scores"], ["# Compute rows, sort, then format."]),
    tests: [
      { args: [{ Ada: [90, 94], Grace: [88, 91] }], expected: ["Ada: 92.0", "Grace: 89.5"] },
      { args: [{ Alan: [70, 80] }], expected: ["Alan: 75.0"] },
      { args: [{ Bea: [100], Cy: [100] }], expected: ["Bea: 100.0", "Cy: 100.0"] },
    ],
    hints: hints(
      "Separate the numeric work from the final string formatting.",
      "Store (name, average) tuples, sort with a key that negates the average and uses the name as a tie-break, then format.",
      "rows.append((name, sum(values) / len(values)))\nrows.sort(key=lambda row: (-row[1], row[0]))\nreport.append(f'{name}: {average:.1f}')",
      "rows.sort(key=lambda row: (-row[1], row[0]))"
    ),
    solution: `def build_report(scores):
    rows = []
    for name, values in scores.items():
        average = sum(values) / len(values)
        rows.append((name, average))
    rows.sort(key=lambda row: (-row[1], row[0]))
    report = []
    for name, average in rows:
        report.append(f"{name}: {average:.1f}")
    return report`,
    visual: { engine: "flow", primary: "rows", ghostLabel: "Sort by average, then format" },
  },
];

export const PYTHON_TRACK = prepareTrack({
  id: PYTHON_TRACK_ID,
  title: "Python from Zero",
  tagline: "Start with first principles and finish with a readable mini project.",
  color: "#3B82A0",
  icon: "code",
  language: "Python",
  runtime: "interpreter",
  levels,
  topics,
  problems,
  freeLevels: 4,
  githubRepoName: "exiomate-python",
  placementQuestions: [
    {
      question: "What does `len([1, 2, 3])` return?",
      options: ["2", "3", "4", "An error"],
      answer: 1,
    },
    {
      question: "Which value is falsy in Python?",
      options: ["1", "\"0\"", "[]", "[0]"],
      answer: 2,
    },
    {
      question: "What is the result of `7 // 2`?",
      options: ["3.5", "3", "4", "1"],
      answer: 1,
    },
    {
      question: "Which method adds an item to the end of a list?",
      options: ["push", "add", "append", "insert"],
      answer: 2,
    },
    {
      question: "What does a dictionary key need to be?",
      options: ["A list", "Hashable", "A function", "Always a string"],
      answer: 1,
    },
  ],
});
