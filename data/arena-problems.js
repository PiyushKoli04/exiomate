import { examplesFrom, hints, makeStarter } from "./problems/_helpers.js";

function arenaProblem(spec) {
  return {
    ...spec,
    isArena: true,
    topicId: spec.topicId || `${spec.track}-arena-${spec.categorySlug || "practice"}`,
    topicTitle: spec.category,
    examples: spec.examples || examplesFrom(spec.tests),
  };
}

const PYTHON_ARENA = [
  arenaProblem({
    id: "arena-py-fizz-buzz-tags",
    number: 1,
    track: "python",
    category: "Loops & Logic",
    categorySlug: "loops",
    title: "FizzBuzz Tags",
    difficulty: "easy",
    estimatedMinutes: 8,
    tags: ["loops", "conditionals", "modulo"],
    prompt: [
      "Given an integer `n`, return a list of strings for numbers `1` through `n`.",
      "Replace multiples of `3` with `\"Fizz\"`, multiples of `5` with `\"Buzz\"`, and multiples of both `3` and `5` with `\"FizzBuzz\"`. Otherwise keep the number as a string.",
    ],
    constraints: ["0 <= n <= 500"],
    functionName: "fizz_buzz_tags",
    starter: makeStarter("fizz_buzz_tags", ["n"], [
      "# Loop from 1 through n inclusive and check divisibility by 15, 3, and 5.",
    ]),
    tests: [
      { args: [5], expected: ["1", "2", "Fizz", "4", "Buzz"] },
      { args: [15], expected: ["1", "2", "Fizz", "4", "Buzz", "Fizz", "7", "8", "Fizz", "Buzz", "11", "Fizz", "13", "14", "FizzBuzz"] },
      { args: [0], expected: [] },
      { args: [3], expected: ["1", "2", "Fizz"] },
    ],
    hints: hints(
      "Check divisibility by both 3 and 5 before checking 3 or 5 individually.",
      "Iterate from 1 to n with range(1, n + 1) and append the matching label to a result list.",
      "result = []\nfor i in 1..n:\n    if i % 15 == 0: append 'FizzBuzz'\n    elif i % 3 == 0: append 'Fizz'\n    elif i % 5 == 0: append 'Buzz'\n    else: append str(i)",
      "result = []\nfor i in range(1, n + 1):\n    if i % 15 == 0:\n        result.append(\"FizzBuzz\")"
    ),
    solution: `def fizz_buzz_tags(n):
    result = []
    for i in range(1, n + 1):
        if i % 15 == 0:
            result.append("FizzBuzz")
        elif i % 3 == 0:
            result.append("Fizz")
        elif i % 5 == 0:
            result.append("Buzz")
        else:
            result.append(str(i))
    return result`,
    visual: { engine: "array", primary: "result", ghostLabel: "Tag numbers 1..n step by step" },
  }),

  arenaProblem({
    id: "arena-py-digit-root",
    number: 2,
    track: "python",
    category: "Math & Loops",
    categorySlug: "math",
    title: "Digital Root Reducer",
    difficulty: "easy",
    estimatedMinutes: 8,
    tags: ["while-loop", "modulo", "math"],
    prompt: [
      "Given a non-negative integer `n`, repeatedly sum all of its digits until only a single-digit number remains, then return it.",
      "For example, `38` becomes `3 + 8 = 11`, and then `1 + 1 = 2`.",
    ],
    constraints: ["0 <= n <= 10^9"],
    functionName: "digital_root",
    starter: makeStarter("digital_root", ["n"], [
      "# Repeat digit summation while n >= 10.",
    ]),
    tests: [
      { args: [38], expected: 2 },
      { args: [0], expected: 0 },
      { args: [9999], expected: 9 },
      { args: [12345], expected: 6 },
    ],
    hints: hints(
      "Use n % 10 to read the last digit and n // 10 to peel it off.",
      "Keep an outer while loop running as long as n >= 10, recomputing the digit sum each round.",
      "while n >= 10:\n    total = 0\n    while n > 0:\n        total += n % 10\n        n //= 10\n    n = total",
      "while n >= 10:\n    total = 0\n    while n > 0:\n        total = total + (n % 10)\n        n = n // 10\n    n = total\nreturn n"
    ),
    solution: `def digital_root(n):
    while n >= 10:
        total = 0
        while n > 0:
            total = total + (n % 10)
            n = n // 10
        n = total
    return n`,
    visual: { engine: "flow", primary: "n", ghostLabel: "Reduce n to a single digit" },
  }),

  arenaProblem({
    id: "arena-py-sum-unique",
    number: 3,
    track: "python",
    category: "Lists & Dictionaries",
    categorySlug: "lists-dicts",
    title: "Sum of Unique Elements",
    difficulty: "easy",
    estimatedMinutes: 10,
    tags: ["lists", "dictionaries", "counting"],
    prompt: [
      "You are given an integer list `nums`.",
      "Return the sum of all numbers that appear **exactly once** in `nums`.",
    ],
    constraints: ["0 <= len(nums) <= 1,000", "-10^4 <= nums[i] <= 10^4"],
    functionName: "sum_of_unique",
    starter: makeStarter("sum_of_unique", ["nums"], [
      "# Count frequencies first, then sum keys whose count is 1.",
    ]),
    tests: [
      { args: [[1, 2, 3, 2]], expected: 4 },
      { args: [[1, 1, 1, 1]], expected: 0 },
      { args: [[1, 2, 3, 4, 5]], expected: 15 },
      { args: [[]], expected: 0 },
    ],
    hints: hints(
      "Knowing whether a value is unique requires seeing the whole list or counting frequencies.",
      "Build a dictionary counts[x] = occurrences, then sum x where counts[x] == 1.",
      "counts = {}\nfor x in nums: counts[x] = counts.get(x, 0) + 1\nsum keys with count == 1",
      "counts = {}\nfor x in nums:\n    counts[x] = counts.get(x, 0) + 1\nreturn sum(k for k in counts if counts[k] == 1)"
    ),
    solution: `def sum_of_unique(nums):
    counts = {}
    for x in nums:
        counts[x] = counts.get(x, 0) + 1
    total = 0
    for key in counts:
        if counts[key] == 1:
            total = total + key
    return total`,
    visual: { engine: "hash", primary: "counts", ghostLabel: "Keep only items seen once" },
  }),

  arenaProblem({
    id: "arena-py-clean-title",
    number: 4,
    track: "python",
    category: "Strings & Formatting",
    categorySlug: "strings",
    title: "Normalize Slug Title",
    difficulty: "easy",
    estimatedMinutes: 10,
    tags: ["strings", "split", "join"],
    prompt: [
      "Given a hyphen-and-space messy URL title string `raw`, convert hyphens to spaces, collapse extra whitespace, and capitalize the first letter of each word (lowercase the rest).",
      "For example, `\"  hello--PYTHON-world  \"` becomes `\"Hello Python World\"`.",
    ],
    constraints: ["0 <= len(raw) <= 5,000"],
    functionName: "normalize_title",
    starter: makeStarter("normalize_title", ["raw"], [
      "# Replace '-' with space, split words, capitalize each word, and join.",
    ]),
    tests: [
      { args: ["  hello--PYTHON-world  "], expected: "Hello Python World" },
      { args: ["python-basics"], expected: "Python Basics" },
      { args: ["---"], expected: "" },
      { args: ["ONE   two   THREE"], expected: "One Two Three" },
    ],
    hints: hints(
      "str.split() with no arguments splits on any amount of whitespace and skips blanks.",
      "Turn '-' into ' ' with replace('-', ' ') before calling split().",
      "words = raw.replace('-', ' ').split()\ncleaned = [w.capitalize() for w in words]\nreturn ' '.join(cleaned)",
      "words = raw.replace(\"-\", \" \").split()\nreturn \" \".join(word.lower().capitalize() for word in words)"
    ),
    solution: `def normalize_title(raw):
    words = raw.replace("-", " ").split()
    out = []
    for word in words:
        out.append(word.lower().capitalize())
    return " ".join(out)`,
    visual: { engine: "flow", primary: "out", ghostLabel: "Normalize tokens and rejoin with single spaces" },
  }),

  arenaProblem({
    id: "arena-py-word-freq",
    number: 5,
    track: "python",
    category: "Lists & Dictionaries",
    categorySlug: "lists-dicts",
    title: "Most Frequent Word",
    difficulty: "easy",
    estimatedMinutes: 12,
    tags: ["dictionaries", "strings", "tie-break"],
    prompt: [
      "Given a sentence string `text` containing space-separated words (case-insensitive), return the word that appears most often in lowercase.",
      "If there is a tie in frequency, return the lexicographically smallest (alphabetically earliest) word. Return `\"\"` if the string has no words.",
    ],
    constraints: ["0 <= len(text) <= 10,000"],
    functionName: "most_frequent_word",
    starter: makeStarter("most_frequent_word", ["text"], [
      "# Normalize to lowercase, count word frequency, break ties alphabetically.",
    ]),
    tests: [
      { args: ["Code fast code clean code"], expected: "code" },
      { args: ["apple banana Apple Banana"], expected: "apple" },
      { args: ["   "], expected: "" },
      { args: ["Zebra ant zebra Ant bat"], expected: "ant" },
    ],
    hints: hints(
      "Convert the text to lowercase before splitting so 'Code' and 'code' share one counter.",
      "Track best_word and best_count as you iterate over the dictionary keys.",
      "if count > best_count or (count == best_count and word < best_word): update best",
      "for word in counts:\n    c = counts[word]\n    if c > best_count or (c == best_count and word < best_word):\n        best_word = word\n        best_count = c"
    ),
    solution: `def most_frequent_word(text):
    words = text.lower().split()
    if not words:
        return ""
    counts = {}
    for word in words:
        counts[word] = counts.get(word, 0) + 1
    best_word = ""
    best_count = 0
    for word in counts:
        count = counts[word]
        if count > best_count or (count == best_count and word < best_word):
            best_word = word
            best_count = count
    return best_word`,
    visual: { engine: "hash", primary: "counts", ghostLabel: "Count lowercase tokens and track the winner" },
  }),

  arenaProblem({
    id: "arena-py-rotate-list",
    number: 6,
    track: "python",
    category: "Lists & Dictionaries",
    categorySlug: "lists-dicts",
    title: "Rotate List Right",
    difficulty: "medium",
    estimatedMinutes: 12,
    tags: ["lists", "slicing", "modulo"],
    prompt: [
      "Given a list `nums` and a non-negative integer `k`, return a new list rotated to the right by `k` steps.",
      "Remember that rotating by `k >= len(nums)` wraps around modulo the length of the list.",
    ],
    constraints: ["0 <= len(nums) <= 1,000", "0 <= k <= 10^6"],
    functionName: "rotate_right",
    starter: makeStarter("rotate_right", ["nums", "k"], [
      "# Handle empty lists, compute shift = k % len(nums), and combine slices.",
    ]),
    tests: [
      { args: [[1, 2, 3, 4, 5], 2], expected: [4, 5, 1, 2, 3] },
      { args: [[10, 20, 30], 4], expected: [30, 10, 20] },
      { args: [[], 3], expected: [] },
      { args: [[7, 8], 0], expected: [7, 8] },
    ],
    hints: hints(
      "What happens when k is 0 or a multiple of len(nums)? Handle empty lists first to avoid division by zero.",
      "Normalize step = k % len(nums). The last step elements move to the front.",
      "if not nums: return []\nshift = k % len(nums)\nif shift == 0: return nums[:]\nreturn nums[-shift:] + nums[:-shift]",
      "shift = k % len(nums)\nreturn nums[len(nums) - shift:] + nums[:len(nums) - shift]"
    ),
    solution: `def rotate_right(nums, k):
    if not nums:
        return []
    shift = k % len(nums)
    if shift == 0:
        return nums[:]
    split_at = len(nums) - shift
    return nums[split_at:] + nums[:split_at]`,
    visual: { engine: "array", primary: "nums", ghostLabel: "Slice tail chunk and move it to the front" },
  }),

  arenaProblem({
    id: "arena-py-group-by-length",
    number: 7,
    track: "python",
    category: "Lists & Dictionaries",
    categorySlug: "lists-dicts",
    title: "Group Words by Length",
    difficulty: "medium",
    estimatedMinutes: 14,
    tags: ["dictionaries", "lists", "grouping"],
    prompt: [
      "Given a list of strings `words`, return a dictionary mapping each word length (integer key) to a sorted list of unique words of that length.",
    ],
    constraints: ["0 <= len(words) <= 1,000", "Each word has length >= 0"],
    functionName: "group_by_length",
    starter: makeStarter("group_by_length", ["words"], [
      "# Bucketing by len(w), avoiding duplicates, then sorting each bucket.",
    ]),
    tests: [
      { args: [["bat", "car", "at", "bat", "to"]], expected: { 2: ["at", "to"], 3: ["bat", "car"] } },
      { args: [[]], expected: {} },
      { args: [["hi", "a", "go", "me"]], expected: { 1: ["a"], 2: ["go", "hi", "me"] } },
    ],
    hints: hints(
      "Every key in the returned dictionary is an integer: len(word).",
      "Before appending word to groups[n], check if it is already inside or collect via sets first.",
      "for w in words:\n    k = len(w)\n    if k not in groups: groups[k] = []\n    if w not in groups[k]: groups[k].append(w)\nsort every bucket",
      "for k in groups:\n    groups[k].sort()"
    ),
    solution: `def group_by_length(words):
    groups = {}
    for word in words:
        size = len(word)
        if size not in groups:
            groups[size] = []
        if word not in groups[size]:
            groups[size].append(word)
    for size in groups:
        groups[size].sort()
    return groups`,
    visual: { engine: "hash", primary: "groups", ghostLabel: "Group unique words into sorted buckets" },
  }),

  arenaProblem({
    id: "arena-py-compress-rle",
    number: 8,
    track: "python",
    category: "Strings & Formatting",
    categorySlug: "strings",
    title: "Run-Length Encode String",
    difficulty: "medium",
    estimatedMinutes: 15,
    tags: ["strings", "loops", "encoding"],
    prompt: [
      "Compress a non-empty or empty string `s` using run-length encoding: replace consecutive runs of the same character with `<char><count>`.",
      "For example, `\"aaabbc\"` becomes `\"a3b2c1\"`. Return `\"\"` for an empty string.",
    ],
    constraints: ["0 <= len(s) <= 5,000"],
    functionName: "rle_encode",
    starter: makeStarter("rle_encode", ["s"], [
      "# Walk character by character, flushing the previous run whenever the character changes.",
    ]),
    tests: [
      { args: ["aaabbc"], expected: "a3b2c1" },
      { args: [""], expected: "" },
      { args: ["xyz"], expected: "x1y1z1" },
      { args: ["aaaa"], expected: "a4" },
    ],
    hints: hints(
      "Keep track of the current character and how many times in a row you have seen it.",
      "When you reach the end of the string, remember to append the final run too!",
      "curr = s[0], run = 1\nfor ch in s[1:]:\n    if ch == curr: run += 1\n    else: flush curr+str(run), reset\nflush final run",
      "parts.append(curr + str(run))"
    ),
    solution: `def rle_encode(s):
    if not s:
        return ""
    parts = []
    curr = s[0]
    run = 1
    for i in range(1, len(s)):
        if s[i] == curr:
            run = run + 1
        else:
            parts.append(curr + str(run))
            curr = s[i]
            run = 1
    parts.append(curr + str(run))
    return "".join(parts)`,
    visual: { engine: "flow", primary: "parts", ghostLabel: "Flush char + run count at each boundary" },
  }),

  arenaProblem({
    id: "arena-py-flatten-pairs",
    number: 9,
    track: "python",
    category: "Lists & Dictionaries",
    categorySlug: "lists-dicts",
    title: "Merge Key-Value Pairs",
    difficulty: "medium",
    estimatedMinutes: 14,
    tags: ["tuples", "dictionaries", "unpacking"],
    prompt: [
      "Given a list of `[key, amount]` pairs where the same key can appear multiple times, return a dictionary summing the total amount per key.",
    ],
    constraints: ["0 <= len(pairs) <= 1,000", "Each entry is [str, int]"],
    functionName: "merge_pairs",
    starter: makeStarter("merge_pairs", ["pairs"], [
      "# Unpack each [key, amount] pair and accumulate totals in a dict.",
    ]),
    tests: [
      { args: [[["apples", 3], ["bananas", 2], ["apples", 5]]], expected: { apples: 8, bananas: 2 } },
      { args: [[]], expected: {} },
      { args: [[["fee", -10], ["fee", 25]]], expected: { fee: 15 } },
    ],
    hints: hints(
      "Read item[0] as the key and item[1] as the amount (or unpack directly in the for loop).",
      "Use totals.get(key, 0) + amount to cleanly handle keys seen for the first time.",
      "totals = {}\nfor key, amount in pairs:\n    totals[key] = totals.get(key, 0) + amount\nreturn totals",
      "totals[key] = totals.get(key, 0) + amount"
    ),
    solution: `def merge_pairs(pairs):
    totals = {}
    for pair in pairs:
        key = pair[0]
        amount = pair[1]
        totals[key] = totals.get(key, 0) + amount
    return totals`,
    visual: { engine: "hash", primary: "totals", ghostLabel: "Accumulate amounts for matching keys" },
  }),

  arenaProblem({
    id: "arena-py-invert-unique",
    number: 10,
    track: "python",
    category: "Lists & Dictionaries",
    categorySlug: "lists-dicts",
    title: "Invert Mapping Safely",
    difficulty: "medium",
    estimatedMinutes: 15,
    tags: ["dictionaries", "sorting"],
    prompt: [
      "Given a dictionary `mapping` whose values are strings, invert it so each original value maps to a **sorted list** of all keys that pointed to it.",
    ],
    constraints: ["0 <= len(mapping) <= 500"],
    functionName: "invert_mapping",
    starter: makeStarter("invert_mapping", ["mapping"], [
      "# Map each value back to a sorted list of original keys.",
    ]),
    tests: [
      { args: [{ alice: "eng", bob: "sales", cara: "eng" }], expected: { eng: ["alice", "cara"], sales: ["bob"] } },
      { args: [{}], expected: {} },
      { args: [{ x: "1", y: "1", a: "1" }], expected: { "1": ["a", "x", "y"] } },
    ],
    hints: hints(
      "Multiple keys can share the same value, so inverted[val] must hold a list, not a single item.",
      "Loop over mapping keys, append each key into inverted[val], then sort every list.",
      "inverted = {}\nfor key in mapping:\n    val = mapping[key]\n    append key to inverted[val]\nfor val in inverted: sort inverted[val]",
      "for val in inverted:\n    inverted[val].sort()"
    ),
    solution: `def invert_mapping(mapping):
    inverted = {}
    for key in mapping:
        val = mapping[key]
        if val not in inverted:
            inverted[val] = []
        inverted[val].append(key)
    for val in inverted:
        inverted[val].sort()
    return inverted`,
    visual: { engine: "hash", primary: "inverted", ghostLabel: "Group keys by value and sort each bucket" },
  }),

  arenaProblem({
    id: "arena-py-matrix-diag-sum",
    number: 11,
    track: "python",
    category: "Nested Lists & Grids",
    categorySlug: "matrix",
    title: "Matrix Diagonal Sum",
    difficulty: "hard",
    estimatedMinutes: 18,
    tags: ["matrix", "loops", "indexing"],
    prompt: [
      "Given an `n x n` square matrix of integers `grid`, return the sum of all numbers on the primary diagonal and secondary diagonal.",
      "Do **not** double-count the center element if `n` is odd (where both diagonals intersect).",
    ],
    constraints: ["0 <= n <= 200", "Each row has length n"],
    functionName: "diagonal_sum",
    starter: makeStarter("diagonal_sum", ["grid"], [
      "# Add grid[i][i] and grid[i][n - 1 - i], avoiding double counting when i == n - 1 - i.",
    ]),
    tests: [
      { args: [[[1, 2, 3], [4, 5, 6], [7, 8, 9]]], expected: 25 },
      { args: [[[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]]], expected: 8 },
      { args: [[[5]]], expected: 5 },
      { args: [[]], expected: 0 },
    ],
    hints: hints(
      "Row i intersects the main diagonal at column i and the anti-diagonal at column n - 1 - i.",
      "A single loop over i from 0 to n - 1 is enough — O(n) time instead of O(n^2)!",
      "for i in range(n):\n    total += grid[i][i]\n    if i != n - 1 - i:\n        total += grid[i][n - 1 - i]",
      "j = n - 1 - i\nif j != i:\n    total = total + grid[i][j]"
    ),
    solution: `def diagonal_sum(grid):
    n = len(grid)
    total = 0
    for i in range(n):
        total = total + grid[i][i]
        j = n - 1 - i
        if j != i:
            total = total + grid[i][j]
    return total`,
    visual: { engine: "dp", primary: "grid", ghostLabel: "Sweep primary and anti-diagonal cells once" },
  }),

  arenaProblem({
    id: "arena-py-eval-mini-calc",
    number: 12,
    track: "python",
    category: "Strings & Parsing",
    categorySlug: "parsing",
    title: "Arithmetic Chain Evaluator",
    difficulty: "hard",
    estimatedMinutes: 20,
    tags: ["strings", "parsing", "accumulator"],
    prompt: [
      "Given a space-free arithmetic expression string `expr` containing non-negative integers and `+` or `-` operators (e.g. `\"12+34-6\"`), evaluate and return its integer result left to right.",
    ],
    constraints: ["1 <= len(expr) <= 1,000", "expr starts with a digit and alternates digits and + or -"],
    functionName: "eval_add_sub",
    starter: makeStarter("eval_add_sub", ["expr"], [
      "# Scan digits to build the current number and apply the pending + or - sign.",
    ]),
    tests: [
      { args: ["12+34-6"], expected: 40 },
      { args: ["100"], expected: 100 },
      { args: ["5-10+20-3"], expected: 12 },
      { args: ["0+0-5"], expected: -5 },
    ],
    hints: hints(
      "Build multi-digit numbers character by character with num = num * 10 + int(ch).",
      "Track sign (+1 or -1). Whenever you hit '+' or '-', fold sign * num into total and reset num.",
      "total = 0, num = 0, sign = 1\nfor ch in expr:\n    if ch.isdigit(): num = num * 10 + int(ch)\n    else: total += sign * num; num = 0; sign = 1 if ch == '+' else -1\nreturn total + sign * num",
      "total = total + sign * num"
    ),
    solution: `def eval_add_sub(expr):
    total = 0
    num = 0
    sign = 1
    for ch in expr:
        if ch.isdigit():
            num = num * 10 + int(ch)
        else:
            total = total + sign * num
            num = 0
            sign = 1 if ch == "+" else -1
    return total + sign * num`,
    visual: { engine: "flow", primary: "total", ghostLabel: "Tokenize integers and apply running sign" },
  }),
];

const DSA_ARENA = [
  arenaProblem({
    id: "arena-dsa-two-sum-sorted",
    number: 13,
    track: "dsa",
    category: "Two Pointers",
    categorySlug: "two-pointers",
    title: "Two Sum II (Sorted Array)",
    difficulty: "easy",
    estimatedMinutes: 12,
    tags: ["two-pointers", "arrays", "sorted"],
    prompt: [
      "Given a sorted non-decreasing integer list `nums` and a `target` integer, return the **0-based indices** `[i, j]` (`i < j`) of two elements whose sum equals `target`.",
      "Return `[]` if no such pair exists. Aim for O(n) time and O(1) extra space.",
    ],
    constraints: ["0 <= len(nums) <= 10,000", "nums is sorted ascending"],
    functionName: "two_sum_sorted",
    starter: makeStarter("two_sum_sorted", ["nums", "target"], [
      "# Place left at 0 and right at len(nums) - 1, moving inward based on total vs target.",
    ]),
    tests: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { args: [[1, 3, 4, 7, 11], 10], expected: [1, 3] },
      { args: [[1, 2, 3], 10], expected: [] },
      { args: [[-5, -1, 0, 4, 9], 3], expected: [1, 3] },
    ],
    hints: hints(
      "Because the list is sorted, increasing the left pointer grows the sum and decreasing right shrinks it.",
      "Use two converging pointers left = 0 and right = len(nums) - 1 while left < right.",
      "while left < right:\n    s = nums[left] + nums[right]\n    if s == target: return [left, right]\n    elif s < target: left += 1\n    else: right -= 1",
      "if s < target:\n    left = left + 1\nelse:\n    right = right - 1"
    ),
    solution: `def two_sum_sorted(nums, target):
    left = 0
    right = len(nums) - 1
    while left < right:
        total = nums[left] + nums[right]
        if total == target:
            return [left, right]
        if total < target:
            left = left + 1
        else:
            right = right - 1
    return []`,
    visual: { engine: "array", primary: "nums", ghostLabel: "Converge left and right pointers toward target" },
  }),

  arenaProblem({
    id: "arena-dsa-max-profit-once",
    number: 14,
    track: "dsa",
    category: "Arrays & Greedy",
    categorySlug: "arrays",
    title: "Best Time to Buy & Sell Stock",
    difficulty: "easy",
    estimatedMinutes: 12,
    tags: ["arrays", "greedy"],
    prompt: [
      "Given an array `prices` where `prices[i]` is the stock price on day `i`, return the maximum profit from one buy and one later sell.",
      "If no profitable transaction exists, return `0`.",
    ],
    constraints: ["0 <= len(prices) <= 10,000", "0 <= prices[i] <= 10^5"],
    functionName: "max_profit",
    starter: makeStarter("max_profit", ["prices"], [
      "# Track the lowest price seen so far and best profit at each day.",
    ]),
    tests: [
      { args: [[7, 1, 5, 3, 6, 4]], expected: 5 },
      { args: [[7, 6, 4, 3, 1]], expected: 0 },
      { args: [[2, 4, 1]], expected: 2 },
      { args: [[]], expected: 0 },
    ],
    hints: hints(
      "To maximize profit selling on day i, you would want to have bought at the minimum price seen before day i.",
      "Maintain two variables in a single O(n) pass: min_price and best_profit.",
      "for price in prices:\n    if price < min_price: min_price = price\n    elif price - min_price > best: best = price - min_price",
      "best = max(best, price - min_price)"
    ),
    solution: `def max_profit(prices):
    if not prices:
        return 0
    min_price = prices[0]
    best = 0
    for price in prices:
        if price < min_price:
            min_price = price
        elif price - min_price > best:
            best = price - min_price
    return best`,
    visual: { engine: "array", primary: "prices", ghostLabel: "Update running floor and best profit delta" },
  }),

  arenaProblem({
    id: "arena-dsa-valid-anagram",
    number: 15,
    track: "dsa",
    category: "Arrays & Hashing",
    categorySlug: "hashing",
    title: "Valid Anagram",
    difficulty: "easy",
    estimatedMinutes: 10,
    tags: ["hashing", "strings"],
    prompt: [
      "Given two strings `s` and `t`, return `True` if `t` is an anagram of `s` (uses the exact same characters with identical frequencies), and `False` otherwise.",
    ],
    constraints: ["0 <= len(s), len(t) <= 10,000"],
    functionName: "is_anagram",
    starter: makeStarter("is_anagram", ["s", "t"], [
      "# Quick length check, then compare character counts via a dictionary.",
    ]),
    tests: [
      { args: ["anagram", "nagaram"], expected: true },
      { args: ["rat", "car"], expected: false },
      { args: ["", ""], expected: true },
      { args: ["aacc", "ccac"], expected: false },
    ],
    hints: hints(
      "Two strings of different lengths can never be anagrams.",
      "Count +1 for characters in s and -1 for characters in t using one hash map.",
      "if len(s) != len(t): return False\nincrement for s, decrement for t; fail if count drops < 0",
      "counts[ch] = counts.get(ch, 0) - 1\nif counts[ch] < 0:\n    return False"
    ),
    solution: `def is_anagram(s, t):
    if len(s) != len(t):
        return False
    counts = {}
    for ch in s:
        counts[ch] = counts.get(ch, 0) + 1
    for ch in t:
        rem = counts.get(ch, 0) - 1
        if rem < 0:
            return False
        counts[ch] = rem
    return True`,
    visual: { engine: "hash", primary: "counts", ghostLabel: "Balance character counts between s and t" },
  }),

  arenaProblem({
    id: "arena-dsa-move-zeroes",
    number: 16,
    track: "dsa",
    category: "Two Pointers",
    categorySlug: "two-pointers",
    title: "Move Zeroes to End",
    difficulty: "easy",
    estimatedMinutes: 12,
    tags: ["two-pointers", "arrays"],
    prompt: [
      "Given an integer list `nums`, return the list with all `0`s moved to the end while keeping the relative order of non-zero elements intact.",
    ],
    constraints: ["0 <= len(nums) <= 10,000"],
    functionName: "move_zeroes",
    starter: makeStarter("move_zeroes", ["nums"], [
      "# Use a write pointer for the next non-zero slot, then swap or zero-fill.",
    ]),
    tests: [
      { args: [[0, 1, 0, 3, 12]], expected: [1, 3, 12, 0, 0] },
      { args: [[0]], expected: [0] },
      { args: [[4, 2, 5]], expected: [4, 2, 5] },
      { args: [[0, 0, 1]], expected: [1, 0, 0] },
    ],
    hints: hints(
      "Think of a fast read pointer and a slow write pointer.",
      "Every time read sees a non-zero, swap nums[write] and nums[read] and advance write.",
      "write = 0\nfor read in range(len(nums)):\n    if nums[read] != 0:\n        swap nums[write], nums[read]; write += 1\nreturn nums",
      "tmp = nums[write]\nnums[write] = nums[read]\nnums[read] = tmp\nwrite = write + 1"
    ),
    solution: `def move_zeroes(nums):
    write = 0
    for read in range(len(nums)):
        if nums[read] != 0:
            tmp = nums[write]
            nums[write] = nums[read]
            nums[read] = tmp
            write = write + 1
    return nums`,
    visual: { engine: "array", primary: "nums", ghostLabel: "Compact non-zero values forward with write pointer" },
  }),

  arenaProblem({
    id: "arena-dsa-search-insert",
    number: 17,
    track: "dsa",
    category: "Binary Search",
    categorySlug: "binary-search",
    title: "Search Insert Position",
    difficulty: "easy",
    estimatedMinutes: 12,
    tags: ["binary-search", "arrays"],
    prompt: [
      "Given a sorted list of distinct integers `nums` and a `target` value, return the index if `target` is found.",
      "If not, return the index where it would be inserted in order. Must run in `O(log n)` time.",
    ],
    constraints: ["0 <= len(nums) <= 10,000", "nums contains distinct values sorted ascending"],
    functionName: "search_insert",
    starter: makeStarter("search_insert", ["nums", "target"], [
      "# Standard binary search; when left crosses right, left is the insert index.",
    ]),
    tests: [
      { args: [[1, 3, 5, 6], 5], expected: 2 },
      { args: [[1, 3, 5, 6], 2], expected: 1 },
      { args: [[1, 3, 5, 6], 7], expected: 4 },
      { args: [[1, 3, 5, 6], 0], expected: 0 },
    ],
    hints: hints(
      "Use lo = 0 and hi = len(nums) - 1, halving the range each iteration.",
      "When the while loop ends without returning, lo points right to the first index larger than target.",
      "while lo <= hi:\n    mid = (lo + hi) // 2\n    if nums[mid] == target: return mid\n    elif nums[mid] < target: lo = mid + 1\n    else: hi = mid - 1\nreturn lo",
      "mid = (lo + hi) // 2"
    ),
    solution: `def search_insert(nums, target):
    lo = 0
    hi = len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return lo`,
    visual: { engine: "array", primary: "nums", ghostLabel: "Halve search space to locate insert slot" },
  }),

  arenaProblem({
    id: "arena-dsa-max-window-sum",
    number: 18,
    track: "dsa",
    category: "Sliding Window",
    categorySlug: "sliding-window",
    title: "Max Sum Subarray of Size K",
    difficulty: "medium",
    estimatedMinutes: 14,
    tags: ["sliding-window", "arrays"],
    prompt: [
      "Given an integer list `nums` and integer `k`, return the maximum sum of any contiguous subarray of exact length `k`.",
      "If `len(nums) < k` or `k <= 0`, return `0`.",
    ],
    constraints: ["0 <= len(nums) <= 10,000"],
    functionName: "max_window_sum",
    starter: makeStarter("max_window_sum", ["nums", "k"], [
      "# Build the initial window of size k, then slide +1 right by adding incoming and subtracting outgoing.",
    ]),
    tests: [
      { args: [[2, 1, 5, 1, 3, 2], 3], expected: 9 },
      { args: [[2, 3, 4, 1, 5], 2], expected: 7 },
      { args: [[-4, -2, -1, -5], 2], expected: -3 },
      { args: [[1, 2], 5], expected: 0 },
    ],
    hints: hints(
      "Re-summing k elements every step takes O(n*k). Slide instead in O(1) per step.",
      "Compute the sum of indices 0..k-1 first. Initialize best to that initial window (critical for negative numbers!).",
      "window = sum(nums[:k]); best = window\nfor i in range(k, len(nums)):\n    window += nums[i] - nums[i - k]\n    if window > best: best = window",
      "window = window + nums[i] - nums[i - k]"
    ),
    solution: `def max_window_sum(nums, k):
    if k <= 0 or len(nums) < k:
        return 0
    window = 0
    for i in range(k):
        window = window + nums[i]
    best = window
    for i in range(k, len(nums)):
        window = window + nums[i] - nums[i - k]
        if window > best:
            best = window
    return best`,
    visual: { engine: "array", primary: "nums", ghostLabel: "Slide fixed k-width window across nums" },
  }),

  arenaProblem({
    id: "arena-dsa-longest-streak",
    number: 19,
    track: "dsa",
    category: "Arrays & Hashing",
    categorySlug: "hashing",
    title: "Longest Consecutive Sequence",
    difficulty: "medium",
    estimatedMinutes: 16,
    tags: ["sets", "hashing", "arrays"],
    prompt: [
      "Given an unsorted list of integers `nums`, return the length of the longest consecutive integer sequence (numbers like `[1, 2, 3, 4]` appearing anywhere in the list).",
      "Your algorithm should run in `O(n)` time without sorting the list.",
    ],
    constraints: ["0 <= len(nums) <= 10,000"],
    functionName: "longest_consecutive",
    starter: makeStarter("longest_consecutive", ["nums"], [
      "# Put numbers in a set; start counting only when (x - 1) is NOT in the set.",
    ]),
    tests: [
      { args: [[100, 4, 200, 1, 3, 2]], expected: 4 },
      { args: [[0, 3, 7, 2, 5, 8, 4, 6, 0, 1]], expected: 9 },
      { args: [[]], expected: 0 },
      { args: [[9, 1, 4, 7, 3, -1, 0, 5, 8, -1, 6]], expected: 7 },
    ],
    hints: hints(
      "A set gives O(1) membership lookups.",
      "Only start expanding a streak from x if (x - 1) is absent from the set, so each sequence is walked once.",
      "seen = set(nums)\nfor x in seen:\n    if (x - 1) not in seen:\n        walk x+1, x+2, ... while in seen",
      "if (x - 1) not in seen:\n    curr = x\n    while curr in seen:\n        curr = curr + 1"
    ),
    solution: `def longest_consecutive(nums):
    seen = set(nums)
    best = 0
    for x in seen:
        if (x - 1) not in seen:
            curr = x
            while curr in seen:
                curr = curr + 1
            length = curr - x
            if length > best:
                best = length
    return best`,
    visual: { engine: "hash", primary: "seen", ghostLabel: "Expand runs only from sequence starts" },
  }),

  arenaProblem({
    id: "arena-dsa-min-stack-ops",
    number: 20,
    track: "dsa",
    category: "Stack & Queue",
    categorySlug: "stack",
    title: "Stack Minimum Query Runner",
    difficulty: "medium",
    estimatedMinutes: 16,
    tags: ["stack", "design"],
    prompt: [
      "Simulate a stack that supports finding its minimum in `O(1)` time.",
      "Given operations such as `\"push 5\"`, `\"pop\"`, and `\"min\"`, return a list containing the integer output for every `\"min\"` query.",
    ],
    constraints: ["1 <= len(ops) <= 2,000", "'pop' and 'min' are only called when stack is non-empty"],
    functionName: "run_min_stack",
    starter: makeStarter("run_min_stack", ["ops"], [
      "# Maintain a parallel mins stack holding the running minimum at each depth.",
    ]),
    tests: [
      { args: [["push -2", "push 0", "push -3", "min", "pop", "min"]], expected: [-3, -2] },
      { args: [["push 4", "push 2", "min", "push 1", "min", "pop", "min"]], expected: [2, 1, 2] },
      { args: [["push 10", "min"]], expected: [10] },
    ],
    hints: hints(
      "A single min variable breaks when the minimum element gets popped.",
      "Store the running minimum at every level in a second parallel stack.",
      "On push x: stack.append(x); mins.append(min(x, mins[-1]) if mins else x). On pop: pop both. On min: output.append(mins[-1]).",
      "if op == \"min\":\n    answers.append(mins[-1])"
    ),
    solution: `def run_min_stack(ops):
    stack = []
    mins = []
    answers = []
    for op in ops:
        if op.startswith("push "):
            val = int(op.split()[1])
            stack.append(val)
            if not mins or val <= mins[-1]:
                mins.append(val)
            else:
                mins.append(mins[-1])
        elif op == "pop":
            stack.pop()
            mins.pop()
        elif op == "min":
            answers.append(mins[-1])
    return answers`,
    visual: { engine: "stack", primary: "mins", ghostLabel: "Keep stack and running mins aligned" },
  }),

  arenaProblem({
    id: "arena-dsa-peak-mountain",
    number: 21,
    track: "dsa",
    category: "Binary Search",
    categorySlug: "binary-search",
    title: "Peak Index in a Mountain Array",
    difficulty: "medium",
    estimatedMinutes: 14,
    tags: ["binary-search", "arrays"],
    prompt: [
      "An array `arr` is a mountain if values strictly increase up to a peak index `p` and then strictly decrease afterward.",
      "Return the peak index `p` in `O(log n)` time.",
    ],
    constraints: ["3 <= len(arr) <= 10,000", "arr is guaranteed to be a valid mountain"],
    functionName: "peak_index",
    starter: makeStarter("peak_index", ["arr"], [
      "# Compare arr[mid] with arr[mid + 1] to decide which slope you are on.",
    ]),
    tests: [
      { args: [[0, 2, 1, 0]], expected: 1 },
      { args: [[0, 10, 5, 2]], expected: 1 },
      { args: [[1, 3, 7, 12, 9, 4]], expected: 3 },
      { args: [[2, 5, 1]], expected: 1 },
    ],
    hints: hints(
      "If arr[mid] < arr[mid + 1], you are still climbing upward — the peak is strictly to the right.",
      "Use lo = 0 and hi = len(arr) - 1 while lo < hi; narrow hi = mid when descending.",
      "while lo < hi:\n    mid = (lo + hi) // 2\n    if arr[mid] < arr[mid + 1]: lo = mid + 1\n    else: hi = mid\nreturn lo",
      "if arr[mid] < arr[mid + 1]:\n    lo = mid + 1\nelse:\n    hi = mid"
    ),
    solution: `def peak_index(arr):
    lo = 0
    hi = len(arr) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if arr[mid] < arr[mid + 1]:
            lo = mid + 1
        else:
            hi = mid
    return lo`,
    visual: { engine: "array", primary: "arr", ghostLabel: "Binary search the slope transition" },
  }),

  arenaProblem({
    id: "arena-dsa-product-except-self",
    number: 22,
    track: "dsa",
    category: "Arrays & Hashing",
    categorySlug: "arrays",
    title: "Product of Array Except Self",
    difficulty: "medium",
    estimatedMinutes: 16,
    tags: ["arrays", "prefix-product"],
    prompt: [
      "Given an integer list `nums`, return a list `answer` such that `answer[i]` is the product of all elements of `nums` except `nums[i]`.",
      "Solve it in `O(n)` time **without using division** (handles zeros naturally!).",
    ],
    constraints: ["1 <= len(nums) <= 5,000"],
    functionName: "product_except_self",
    starter: makeStarter("product_except_self", ["nums"], [
      "# First pass left-to-right stores prefix products; second pass right-to-left multiplies suffix products.",
    ]),
    tests: [
      { args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
      { args: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
      { args: [[5, 2]], expected: [2, 5] },
    ],
    hints: hints(
      "Everything except nums[i] equals (product of items left of i) * (product of items right of i).",
      "Store prefix products directly into out, then multiply by a running suffix variable walking backward.",
      "prefix = 1 -> out[i] = prefix; prefix *= nums[i]\nsuffix = 1 -> out[i] *= suffix; suffix *= nums[i]",
      "suffix = 1\nfor i in range(n - 1, -1, -1):\n    out[i] = out[i] * suffix\n    suffix = suffix * nums[i]"
    ),
    solution: `def product_except_self(nums):
    n = len(nums)
    out = [1] * n
    prefix = 1
    for i in range(n):
        out[i] = prefix
        prefix = prefix * nums[i]
    suffix = 1
    for i in range(n - 1, -1, -1):
        out[i] = out[i] * suffix
        suffix = suffix * nums[i]
    return out`,
    visual: { engine: "array", primary: "out", ghostLabel: "Multiply prefix pass and suffix pass in place" },
  }),

  arenaProblem({
    id: "arena-dsa-subarray-sum-k",
    number: 23,
    track: "dsa",
    category: "Prefix Sum & Hashing",
    categorySlug: "prefix-sum",
    title: "Subarray Sum Equals K",
    difficulty: "hard",
    estimatedMinutes: 20,
    tags: ["prefix-sum", "hashing", "arrays"],
    prompt: [
      "Given an integer list `nums` (which may contain negative numbers) and an integer `k`, return the total number of contiguous subarrays whose elements sum to `k`.",
    ],
    constraints: ["0 <= len(nums) <= 10,000", "-1,000 <= nums[i] <= 1,000"],
    functionName: "subarray_sum_k",
    starter: makeStarter("subarray_sum_k", ["nums", "k"], [
      "# Store frequency of each prefix sum seen; look up (curr_sum - k).",
    ]),
    tests: [
      { args: [[1, 1, 1], 2], expected: 2 },
      { args: [[1, 2, 3], 3], expected: 2 },
      { args: [[3, 4, -7, 1, 3, 3, 1, -4], 7], expected: 4 },
      { args: [[1], 0], expected: 0 },
    ],
    hints: hints(
      "Sliding window fails when negative numbers are allowed. Use cumulative prefix sums instead.",
      "If current prefix sum is P, any earlier prefix with sum (P - k) marks a valid subarray ending here.",
      "seen = {0: 1}\nfor x in nums:\n    curr += x\n    total += seen.get(curr - k, 0)\n    seen[curr] = seen.get(curr, 0) + 1",
      "total = total + seen.get(curr - k, 0)\nseen[curr] = seen.get(curr, 0) + 1"
    ),
    solution: `def subarray_sum_k(nums, k):
    seen = {0: 1}
    curr = 0
    total = 0
    for x in nums:
        curr = curr + x
        total = total + seen.get(curr - k, 0)
        seen[curr] = seen.get(curr, 0) + 1
    return total`,
    visual: { engine: "hash", primary: "seen", ghostLabel: "Lookup (prefix - k) in prefix frequency map" },
  }),

  arenaProblem({
    id: "arena-dsa-climb-stairs-cost",
    number: 24,
    track: "dsa",
    category: "Dynamic Programming",
    categorySlug: "dp",
    title: "Min Cost Climbing Stairs",
    difficulty: "hard",
    estimatedMinutes: 18,
    tags: ["dp", "recursion"],
    prompt: [
      "You are given an integer list `cost` where `cost[i]` is the price of step `i`. Once you pay the cost, you can climb either `1` or `2` steps.",
      "You may start from index `0` or index `1`. Return the minimum total cost to reach the top (one step past the end of `cost`).",
    ],
    constraints: ["2 <= len(cost) <= 1,000", "0 <= cost[i] <= 1,000"],
    functionName: "min_cost_stairs",
    starter: makeStarter("min_cost_stairs", ["cost"], [
      "# Track minimum cost to reach two steps ago and one step ago.",
    ]),
    tests: [
      { args: [[10, 15, 20]], expected: 15 },
      { args: [[1, 100, 1, 1, 1, 100, 1, 1, 100, 1]], expected: 6 },
      { args: [[5, 8]], expected: 5 },
    ],
    hints: hints(
      "To arrive cleanly at step i (for free until you step off), you must have come from step i-1 or step i-2.",
      "Maintain only two state variables: prev2 and prev1 representing minimum costs to stand on steps i-2 and i-1.",
      "prev2 = 0; prev1 = 0\nfor i in range(2, len(cost) + 1):\n    curr = min(prev1 + cost[i - 1], prev2 + cost[i - 2])\n    prev2, prev1 = prev1, curr\nreturn prev1",
      "curr = min(prev1 + cost[i - 1], prev2 + cost[i - 2])"
    ),
    solution: `def min_cost_stairs(cost):
    prev2 = 0
    prev1 = 0
    for i in range(2, len(cost) + 1):
        one_step = prev1 + cost[i - 1]
        two_step = prev2 + cost[i - 2]
        curr = one_step if one_step < two_step else two_step
        prev2 = prev1
        prev1 = curr
    return prev1`,
    visual: { engine: "dp", primary: "cost", ghostLabel: "Advance rolling DP minimum cost window" },
  }),
];

const CYBER_ARENA = [
  arenaProblem({
    id: "arena-cy-mask-token",
    number: 25,
    track: "cybersecurity",
    category: "Secrets & Redaction",
    categorySlug: "redaction",
    title: "Mask Secret API Token",
    difficulty: "easy",
    estimatedMinutes: 10,
    tags: ["redaction", "strings", "defensive"],
    prompt: [
      "Logs should never leak raw secrets. Write a helper `mask_token(token)` that keeps only the last `4` characters visible and replaces every earlier character with `*`.",
      "If `len(token) <= 4`, mask the entire token with `*`s so nothing leaks.",
    ],
    constraints: ["0 <= len(token) <= 256"],
    functionName: "mask_token",
    starter: makeStarter("mask_token", ["token"], [
      "# If short (<= 4), return '*' * len(token); otherwise mask prefix and keep last 4 chars.",
    ]),
    tests: [
      { args: ["sk_live_9876abcd"], expected: "************abcd" },
      { args: ["secret"], expected: "**cret" },
      { args: ["1234"], expected: "****" },
      { args: [""], expected: "" },
    ],
    hints: hints(
      "Strings shorter than or equal to 4 chars need full redaction so the secret isn't revealed verbatim.",
      "Count hidden_len = len(token) - 4 and concatenate '*' * hidden_len + token[-4:].",
      "if len(token) <= 4: return '*' * len(token)\nreturn '*' * (len(token) - 4) + token[-4:]",
      "return \"*\" * (len(token) - 4) + token[-4:]"
    ),
    solution: `def mask_token(token):
    if len(token) <= 4:
        return "*" * len(token)
    hidden = len(token) - 4
    return ("*" * hidden) + token[hidden:]`,
    visual: { engine: "flow", primary: "token", ghostLabel: "Redact secret prefix before writing logs" },
  }),

  arenaProblem({
    id: "arena-cy-password-policy",
    number: 26,
    track: "cybersecurity",
    category: "Authentication",
    categorySlug: "auth",
    title: "Password Policy Validator",
    difficulty: "easy",
    estimatedMinutes: 12,
    tags: ["auth", "validation", "strings"],
    prompt: [
      "Check whether a candidate password `pwd` meets a defensive baseline policy:",
      "At least `10` characters, contains no whitespace, and includes at least one uppercase letter, one lowercase letter, and one digit.",
    ],
    constraints: ["0 <= len(pwd) <= 128"],
    functionName: "meets_password_policy",
    starter: makeStarter("meets_password_policy", ["pwd"], [
      "# Track boolean flags while inspecting each character once.",
    ]),
    tests: [
      { args: ["BlueTeam99"], expected: true },
      { args: ["short9A"], expected: false },
      { args: ["alllowercase99"], expected: false },
      { args: ["Blue Team 99"], expected: false },
      { args: ["NoDigitsHere"], expected: false },
    ],
    hints: hints(
      "Fail fast if len(pwd) < 10.",
      "Loop once updating has_upper, has_lower, and has_digit, and immediately return False on whitespace.",
      "Check len >= 10, no spaces, and all three character-class flags True at the end.",
      "if ch == \" \" or ch == \"\\t\":\n    return False"
    ),
    solution: `def meets_password_policy(pwd):
    if len(pwd) < 10:
        return False
    has_upper = False
    has_lower = False
    has_digit = False
    for ch in pwd:
        if ch == " " or ch == "\\t" or ch == "\\n":
            return False
        if ch.isdigit():
            has_digit = True
        elif ch.isalpha():
            if ch == ch.upper() and ch != ch.lower():
                has_upper = True
            elif ch == ch.lower() and ch != ch.upper():
                has_lower = True
    return has_upper and has_lower and has_digit`,
    visual: { engine: "flow", primary: "pwd", ghostLabel: "Enforce baseline character class rules" },
  }),

  arenaProblem({
    id: "arena-cy-sanitize-filename",
    number: 27,
    track: "cybersecurity",
    category: "Input Validation",
    categorySlug: "validation",
    title: "Path Traversal Filename Check",
    difficulty: "medium",
    estimatedMinutes: 14,
    tags: ["security", "validation", "paths"],
    prompt: [
      "Verify that a user-supplied filename `name` is safe to store inside an upload folder.",
      "Return `True` only if `name` is non-empty, contains no slashes (`/` or `\\`), does not contain `..`, has at most one dot extension, and uses only letters, digits, underscores, hyphens, or a single dot.",
    ],
    constraints: ["0 <= len(name) <= 255"],
    functionName: "is_safe_filename",
    starter: makeStarter("is_safe_filename", ["name"], [
      "# Reject empty names, path separators, '..', and non-allowlisted characters.",
    ]),
    tests: [
      { args: ["report_2026.pdf"], expected: true },
      { args: ["../../etc/passwd"], expected: false },
      { args: ["bad\\file.txt"], expected: false },
      { args: [".hidden"], expected: false },
      { args: ["a.b.txt"], expected: false },
    ],
    hints: hints(
      "Never build an allowlist by deleting '../' once — reject unsafe patterns outright (fail closed).",
      "Also check that a filename does not start or end with '.' and has dot_count <= 1.",
      "if not name or '..' in name or '/' in name or '\\\\' in name: return False\nverify allowlisted chars and <= 1 dot not on boundaries",
      "if not (ch.isalnum() or ch in \"_-.\"):\n    return False"
    ),
    solution: `def is_safe_filename(name):
    if not name or len(name) > 128:
        return False
    if "/" in name or "\\\\" in name or ".." in name:
        return False
    if name[0] == "." or name[-1] == ".":
        return False
    dots = 0
    for ch in name:
        if ch == ".":
            dots = dots + 1
            if dots > 1:
                return False
        elif not (ch.isalnum() or ch == "_" or ch == "-"):
            return False
    return True`,
    visual: { engine: "flow", primary: "name", ghostLabel: "Enforce strict allowlist against path traversal" },
  }),

  arenaProblem({
    id: "arena-cy-failed-login-burst",
    number: 28,
    track: "cybersecurity",
    category: "Log Analysis",
    categorySlug: "logs",
    title: "Flag High-Failure Source IPs",
    difficulty: "medium",
    estimatedMinutes: 15,
    tags: ["logs", "dictionaries", "blue-team"],
    prompt: [
      "Given auth log lines formatted as `\"IP STATUS\"` (e.g. `\"10.0.0.5 FAIL\"` or `\"10.0.0.5 OK\"`) and an alert threshold `limit`, return a sorted list of unique IP addresses that accumulated **at least** `limit` `FAIL` events.",
    ],
    constraints: ["0 <= len(logs) <= 5,000", "limit >= 1"],
    functionName: "flagged_ips",
    starter: makeStarter("flagged_ips", ["logs", "limit"], [
      "# Count only FAIL entries per IP, then filter and sort flagged IPs.",
    ]),
    tests: [
      { args: [["10.0.0.1 FAIL", "10.0.0.2 OK", "10.0.0.1 FAIL", "10.0.0.1 FAIL"], 3], expected: ["10.0.0.1"] },
      { args: [["192.168.1.9 FAIL", "192.168.1.2 FAIL", "192.168.1.2 FAIL", "192.168.1.9 FAIL"], 2], expected: ["192.168.1.2", "192.168.1.9"] },
      { args: [["10.0.0.5 OK", "10.0.0.5 OK"], 1], expected: [] },
    ],
    hints: hints(
      "Split each log line on whitespace into [ip, status].",
      "Only increment the dictionary counter when status == 'FAIL'.",
      "Collect every ip whose failure count >= limit into a list and sort it alphabetically.",
      "flagged.sort()\nreturn flagged"
    ),
    solution: `def flagged_ips(logs, limit):
    fails = {}
    for line in logs:
        parts = line.split()
        if len(parts) < 2:
            continue
        ip = parts[0]
        status = parts[1]
        if status == "FAIL":
            fails[ip] = fails.get(ip, 0) + 1
    flagged = []
    for ip in fails:
        if fails[ip] >= limit:
            flagged.append(ip)
    flagged.sort()
    return flagged`,
    visual: { engine: "hash", primary: "fails", ghostLabel: "Aggregate auth failures per IP for blue-team alert" },
  }),

  arenaProblem({
    id: "arena-cy-allowlist-ports",
    number: 29,
    track: "cybersecurity",
    category: "Network Policy",
    categorySlug: "network",
    title: "Firewall Port Policy Audit",
    difficulty: "medium",
    estimatedMinutes: 15,
    tags: ["sets", "firewall", "sorting"],
    prompt: [
      "Given a list of integers `open_ports` found on a host and a list of approved integers `allowed_ports`, return a sorted list of unique unauthorized open ports (present in `open_ports`, absent from `allowed_ports`).",
    ],
    constraints: ["0 <= len(open_ports), len(allowed_ports) <= 5,000"],
    functionName: "unauthorized_ports",
    starter: makeStarter("unauthorized_ports", ["open_ports", "allowed_ports"], [
      "# Convert allowed_ports to a set and collect open ports outside it.",
    ]),
    tests: [
      { args: [[22, 80, 23, 443, 3389, 23], [22, 80, 443]], expected: [23, 3389] },
      { args: [[80, 443], [22, 80, 443]], expected: [] },
      { args: [[8080, 21, 8080], []], expected: [21, 8080] },
    ],
    hints: hints(
      "Duplicate ports in open_ports should only appear once in your audit report.",
      "Convert both inputs to sets to take the set difference in O(n + m) time.",
      "extra = list(set(open_ports) - set(allowed_ports))\nextra.sort()\nreturn extra",
      "allowed = set(allowed_ports)\nbad = sorted(list(set(open_ports) - allowed))"
    ),
    solution: `def unauthorized_ports(open_ports, allowed_ports):
    allowed = set(allowed_ports)
    seen = set()
    flagged = []
    for port in open_ports:
        if port not in allowed and port not in seen:
            seen.add(port)
            flagged.append(port)
    flagged.sort()
    return flagged`,
    visual: { engine: "hash", primary: "allowed", ghostLabel: "Diff active ports against approved allowlist" },
  }),

  arenaProblem({
    id: "arena-cy-constant-time-match",
    number: 30,
    track: "cybersecurity",
    category: "Cryptography Basics",
    categorySlug: "crypto",
    title: "Fixed-Time Token Comparison",
    difficulty: "hard",
    estimatedMinutes: 16,
    tags: ["crypto", "security", "strings"],
    prompt: [
      "Comparing secret tokens character-by-character and stopping early on the first mismatch can leak secret prefixes via timing side-channels.",
      "Implement `constant_time_equal(a, b)` so that when `len(a) == len(b)`, it inspects **every** character position before returning `True` or `False` (avoiding early `return False` inside the loop).",
    ],
    constraints: ["0 <= len(a), len(b) <= 5,000"],
    functionName: "constant_time_equal",
    starter: makeStarter("constant_time_equal", ["a", "b"], [
      "# Accumulate mismatch count across all positions without returning early inside the loop.",
    ]),
    tests: [
      { args: ["sig_9a8f1c", "sig_9a8f1c"], expected: true },
      { args: ["sig_9a8f1c", "sig_9a8f1d"], expected: false },
      { args: ["short", "longer"], expected: false },
      { args: ["", ""], expected: true },
    ],
    hints: hints(
      "If lengths differ, return False immediately before inspecting bytes.",
      "Accumulate mismatches via XOR (ord(a[i]) ^ ord(b[i])) or a diff counter updated for all i.",
      "if len(a) != len(b): return False\ndiff = 0\nfor i in range(len(a)):\n    diff = diff | (ord(a[i]) ^ ord(b[i]))\nreturn diff == 0",
      "diff = diff | (ord(a[i]) ^ ord(b[i]))"
    ),
    solution: `def constant_time_equal(a, b):
    if len(a) != len(b):
        return False
    diff = 0
    for i in range(len(a)):
        diff = diff | (ord(a[i]) ^ ord(b[i]))
    return diff == 0`,
    visual: { engine: "bit", primary: "diff", ghostLabel: "XOR every character pair before checking zero diff" },
  }),
];

export const ARENA_PROBLEMS = [...PYTHON_ARENA, ...DSA_ARENA, ...CYBER_ARENA];
