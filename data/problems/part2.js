import { examplesFrom, hints, makeStarter } from "./_helpers.js";

export const part2 = [
  {
    id: "valid-parentheses",
    topicId: "stacks-queues",
    title: "Valid Parentheses",
    difficulty: "easy",
    tags: ["stack", "strings"],
    prompt: [
      "Given a string containing only <code>(</code>, <code>)</code>, <code>{</code>, <code>}</code>, <code>[</code> and <code>]</code>, determine whether the brackets are correctly opened and closed.",
      "A closing bracket must match the most recently opened unmatched bracket. That is the definition of last-in-first-out — use a stack.",
    ],
    constraints: ["0 ≤ s.length ≤ 100,000", "s contains only bracket characters"],
    functionName: "valid_parentheses",
    starter: makeStarter("valid_parentheses", ["s"], [
      "# Push opening brackets. On a closing bracket, compare with the stack top.",
      "# The string is valid only if the stack is empty at the end.",
    ]),
    tests: [
      { args: ["()"], expected: true },
      { args: ["()[]{}"], expected: true },
      { args: ["(]"], expected: false },
      { args: ["([)]"], expected: false },
      { args: ["{[]}"], expected: true },
    ],
    hints: hints(
      "Which bracket must a closing bracket match? Not any open bracket — the most recent one.",
      "Use a stack of opening brackets. On a close, the stack top must be its partner. If the stack is empty or mismatched, return false immediately.",
      "stack = []\nfor char in s:\n    if char is an opener: push\n    else:\n        if stack empty or top mismatches: return false\n        pop\nreturn stack is empty",
      "if not stack or stack[-1] != pairs[char]:\n    return False\nstack.pop()"
    ),
    solution: `def valid_parentheses(s):
    pairs = {')': '(', ']': '[', '}': '{'}
    stack = []
    for char in s:
        if char == '(' or char == '[' or char == '{':
            stack.append(char)
        else:
            if not stack or stack[-1] != pairs[char]:
                return False
            stack.pop()
    return len(stack) == 0`,
    visual: {
      engine: "stack",
      primary: "stack",
      ghostLabel: "Compare the closing bracket with the top of the stack",
    },
  },
  {
    id: "daily-temperatures",
    topicId: "stacks-queues",
    title: "Daily Temperatures",
    difficulty: "medium",
    tags: ["stack", "monotonic-stack", "arrays"],
    prompt: [
      "Given a list of daily temperatures, return a list where each entry tells you how many days you must wait until a warmer temperature. If no warmer day exists, use <code>0</code>.",
      "Keep a stack of indices whose warmer day has not yet arrived. When a new, warmer temperature appears, it resolves every colder waiting index on top of the stack.",
    ],
    constraints: ["0 ≤ temperatures.length ≤ 100,000", "0 ≤ temperatures[i] ≤ 100"],
    functionName: "daily_temperatures",
    starter: makeStarter("daily_temperatures", ["temperatures"], [
      "# Store indices in a stack, not temperatures.",
      "# Resolve smaller waiting temperatures before pushing the current index.",
    ]),
    tests: [
      {
        args: [[73, 74, 75, 71, 69, 72, 76, 73]],
        expected: [1, 1, 4, 2, 1, 1, 0, 0],
      },
      { args: [[30, 40, 50, 60]], expected: [1, 1, 1, 0] },
      { args: [[30, 60, 90]], expected: [1, 1, 0] },
      { args: [[90, 80, 70]], expected: [0, 0, 0] },
    ],
    hints: hints(
      "Each day either waits for the future or immediately resolves older days. Which older days does it resolve?",
      "Maintain a monotonic stack of indices with decreasing temperatures. While today's temperature is greater than the temperature at the top index, pop and record the wait.",
      "result = [0] * n\nstack = []\nfor i in range(n):\n    while stack and temperatures[stack[-1]] < temperatures[i]:\n        index = stack.pop()\n        result[index] = i - index\n    stack.append(i)\nreturn result",
      "while stack and temperatures[stack[-1]] < temperatures[i]:\n    index = stack.pop()\n    result[index] = i - index"
    ),
    solution: `def daily_temperatures(temperatures):
    result = [0] * len(temperatures)
    stack = []
    for i in range(len(temperatures)):
        while stack and temperatures[stack[-1]] < temperatures[i]:
            index = stack.pop()
            result[index] = i - index
        stack.append(i)
    return result`,
    visual: {
      engine: "stack",
      primary: "stack",
      initial: [73, 74, 75, 71, 69, 72, 76, 73],
      ghostLabel: "Pop colder waiting indices and record their wait",
    },
  },
  {
    id: "binary-search",
    topicId: "searching",
    title: "Binary Search",
    difficulty: "easy",
    tags: ["binary-search", "arrays"],
    prompt: [
      "Given a sorted list of distinct integers and a target, return the index of the target, or <code>-1</code> if it is absent.",
      "Compare the middle element with the target and eliminate half of the remaining range on every iteration. Track <code>low</code>, <code>high</code>, and <code>mid</code> explicitly.",
    ],
    constraints: ["0 ≤ nums.length ≤ 1,000,000", "nums is sorted in strictly increasing order"],
    functionName: "binary_search",
    starter: makeStarter("binary_search", ["nums", "target"], [
      "# Set low and high as inclusive bounds.",
      "# While low <= high, inspect the middle value.",
    ]),
    tests: [
      { args: [[-1, 0, 3, 5, 9, 12], 9], expected: 4 },
      { args: [[-1, 0, 3, 5, 9, 12], 2], expected: -1 },
      { args: [[5], 5], expected: 0 },
      { args: [[1, 3, 5, 7, 9, 11, 13, 15], 13], expected: 6 },
    ],
    hints: hints(
      "If the middle value is too small, which half can you ignore completely?",
      "Binary search on inclusive bounds. If nums[mid] < target, low = mid + 1; otherwise high = mid − 1. This runs in O(log n).",
      "low = 0, high = n - 1\nwhile low <= high:\n    mid = low + (high - low) // 2\n    if nums[mid] == target: return mid\n    if nums[mid] < target: low = mid + 1\n    else: high = mid - 1\nreturn -1",
      "mid = low + (high - low) // 2\nif nums[mid] < target:\n    low = mid + 1\nelse:\n    high = mid - 1"
    ),
    solution: `def binary_search(nums, target):
    low = 0
    high = len(nums) - 1
    while low <= high:
        mid = low + (high - low) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`,
    visual: {
      engine: "array",
      primary: "nums",
      initial: [1, 3, 5, 7, 9, 11, 13, 15],
      ghostLabel: "Eliminate the half that cannot contain the target",
    },
  },
  {
    id: "search-insert",
    topicId: "searching",
    title: "Search Insert Position",
    difficulty: "easy",
    tags: ["binary-search", "arrays"],
    prompt: [
      "Given a sorted list of distinct integers and a target, return the index where the target is found. If it is not present, return the index where it should be inserted to keep the list sorted.",
      "This is binary search where a miss returns the left boundary — the first position whose value is greater than the target.",
    ],
    constraints: ["0 ≤ nums.length ≤ 100,000", "nums is sorted in strictly increasing order"],
    functionName: "search_insert",
    starter: makeStarter("search_insert", ["nums", "target"], [
      "# On a miss, what does the final low pointer represent?",
    ]),
    tests: [
      { args: [[1, 3, 5, 6], 5], expected: 2 },
      { args: [[1, 3, 5, 6], 2], expected: 1 },
      { args: [[1, 3, 5, 6], 7], expected: 4 },
      { args: [[1, 3, 5, 6], 0], expected: 0 },
      { args: [[], 9], expected: 0 },
    ],
    hints: hints(
      "When the loop ends without a match, low has walked just past every value smaller than the target.",
      "Use standard lower-bound binary search. Return low whether the loop finds the target or not.",
      "low = 0, high = n - 1\nwhile low <= high:\n    mid = ...\n    if nums[mid] == target: return mid\n    if nums[mid] < target: low = mid + 1\n    else: high = mid - 1\nreturn low",
      "if nums[mid] < target:\n    low = mid + 1\nelse:\n    high = mid - 1\nreturn low"
    ),
    solution: `def search_insert(nums, target):
    low = 0
    high = len(nums) - 1
    while low <= high:
        mid = low + (high - low) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return low`,
    visual: {
      engine: "array",
      primary: "nums",
      initial: [1, 3, 5, 6],
      ghostLabel: "The final low is the insertion index",
    },
  },
  {
    id: "search-range",
    topicId: "searching",
    title: "Find First and Last Position",
    difficulty: "medium",
    tags: ["binary-search", "arrays"],
    prompt: [
      "Given a sorted list of integers and a target, return <code>[first_index, last_index]</code> of the target. If the target does not occur, return <code>[-1, -1]</code>.",
      "When you find a match, do not stop — keep searching left to find the first occurrence and right to find the last. Two boundary searches keep the total time O(log n).",
    ],
    constraints: ["0 ≤ nums.length ≤ 100,000", "nums is sorted in non-decreasing order"],
    functionName: "search_range",
    starter: makeStarter("search_range", ["nums", "target"], [
      "# Write a helper for the first insertion point, then use it twice.",
    ]),
    tests: [
      { args: [[5, 7, 7, 8, 8, 10], 8], expected: [3, 4] },
      { args: [[5, 7, 7, 8, 8, 10], 6], expected: [-1, -1] },
      { args: [[], 0], expected: [-1, -1] },
      { args: [[1], 1], expected: [0, 0] },
      { args: [[2, 2, 2, 2], 2], expected: [0, 3] },
    ],
    hints: hints(
      "Finding any occurrence is not enough. How can you make binary search prefer the leftmost or rightmost copy?",
      "Find the first index where nums[i] >= target. If that position is out of bounds or not the target, there is no range. Then find the last index by searching for the first value strictly greater than target and subtract one.",
      "first = lower_bound(target)\nif first == n or nums[first] != target: return [-1, -1]\nlast = lower_bound(target + 1) - 1\nreturn [first, last]",
      "while low < high:\n    mid = low + (high - low) // 2\n    if nums[mid] < target:\n        low = mid + 1\n    else:\n        high = mid"
    ),
    solution: `def search_range(nums, target):
    def lower_bound(value):
        low = 0
        high = len(nums)
        while low < high:
            mid = low + (high - low) // 2
            if nums[mid] < value:
                low = mid + 1
            else:
                high = mid
        return low

    first = lower_bound(target)
    if first == len(nums) or nums[first] != target:
        return [-1, -1]
    last = lower_bound(target + 1) - 1
    return [first, last]`,
    visual: {
      engine: "array",
      primary: "nums",
      initial: [5, 7, 7, 8, 8, 10],
      ghostLabel: "Search left for the first copy, right for the last",
    },
  },
  {
    id: "bubble-sort",
    topicId: "sorting",
    title: "Bubble Sort",
    difficulty: "easy",
    tags: ["sorting", "arrays", "comparisons"],
    prompt: [
      "Implement bubble sort: repeatedly compare adjacent values and swap them when they are out of order. Return the sorted list.",
      "Each full pass bubbles the largest remaining value to its final position, so the unsorted boundary shrinks by one per pass.",
    ],
    constraints: ["0 ≤ values.length ≤ 2,000", "−10,000 ≤ values[i] ≤ 10,000"],
    functionName: "bubble_sort",
    starter: makeStarter("bubble_sort", ["values"], [
      "# Compare neighbours inside a shrinking pass.",
      "# Swap when the left value is larger.",
    ]),
    tests: [
      { args: [[7, 2, 9, 4, 1, 8, 3]], expected: [1, 2, 3, 4, 7, 8, 9] },
      { args: [[]], expected: [] },
      { args: [[1]], expected: [1] },
      { args: [[5, 4, 3, 2, 1]], expected: [1, 2, 3, 4, 5] },
    ],
    hints: hints(
      "After one complete pass, where is the largest value guaranteed to be?",
      "Bubble sort compares adjacent pairs. Use a tuple swap when out of order and shrink the inner loop by one each outer pass.",
      "for i in range(n):\n    for j in range(0, n - i - 1):\n        if values[j] > values[j + 1]:\n            swap\nreturn values",
      "if values[j] > values[j + 1]:\n    values[j], values[j + 1] = values[j + 1], values[j]"
    ),
    solution: `def bubble_sort(values):
    n = len(values)
    for i in range(n):
        for j in range(0, n - i - 1):
            if values[j] > values[j + 1]:
                values[j], values[j + 1] = values[j + 1], values[j]
    return values`,
    visual: {
      engine: "sorting",
      primary: "values",
      initial: [7, 2, 9, 4, 1, 8, 3],
      ghostLabel: "Compare the pair; swap if the left side is larger",
    },
  },
  {
    id: "sort-colors",
    topicId: "sorting",
    title: "Sort Colors",
    difficulty: "medium",
    tags: ["sorting", "arrays", "counting-sort"],
    prompt: [
      "Given a list containing only <code>0</code>, <code>1</code>, and <code>2</code>, sort it in place and return it.",
      "A counting sort is perfect here: tally each color, then overwrite the array. This is O(n) because the value range is constant.",
    ],
    constraints: ["0 ≤ nums.length ≤ 100,000", "nums[i] is 0, 1, or 2"],
    functionName: "sort_colors",
    starter: makeStarter("sort_colors", ["nums"], [
      "# Count the occurrences of 0, 1, and 2.",
      "# Overwrite the list in sorted order.",
    ]),
    tests: [
      { args: [[2, 0, 2, 1, 1, 0]], expected: [0, 0, 1, 1, 2, 2] },
      { args: [[2, 0, 1]], expected: [0, 1, 2] },
      { args: [[]], expected: [] },
      { args: [[1, 1, 0, 0, 2, 2]], expected: [0, 0, 1, 1, 2, 2] },
    ],
    hints: hints(
      "You do not need to compare values against each other. There are only three possible values.",
      "Count how many zeros, ones, and twos exist. Then write those counts back into the array sequentially. This is O(n) counting sort.",
      "counts = [0, 0, 0]\nfor value in nums: counts[value] += 1\nindex = 0\nfor color in range(3):\n    write counts[color] copies\nreturn nums",
      "index = 0\nfor color in range(3):\n    for _ in range(counts[color]):\n        nums[index] = color\n        index += 1"
    ),
    solution: `def sort_colors(nums):
    counts = [0, 0, 0]
    for value in nums:
        counts[value] = counts[value] + 1
    index = 0
    for color in range(3):
        for _ in range(counts[color]):
            nums[index] = color
            index = index + 1
    return nums`,
    visual: {
      engine: "sorting",
      primary: "nums",
      initial: [2, 0, 2, 1, 1, 0],
      ghostLabel: "Tally each color, then overwrite from left to right",
    },
  },
  {
    id: "contains-duplicate",
    topicId: "hashing",
    title: "Contains Duplicate",
    difficulty: "easy",
    tags: ["hash-set", "arrays"],
    prompt: [
      "Given a list of integers, return <code>true</code> if any value appears at least twice.",
      "A set remembers everything you have seen. Before adding a value, check whether it is already present — one pass, average O(n).",
    ],
    constraints: ["0 ≤ nums.length ≤ 200,000", "−1,000,000,000 ≤ nums[i] ≤ 1,000,000,000"],
    functionName: "contains_duplicate",
    starter: makeStarter("contains_duplicate", ["nums"], [
      "# Maintain a set of seen values.",
    ]),
    tests: [
      { args: [[1, 2, 3, 1]], expected: true },
      { args: [[1, 2, 3, 4]], expected: false },
      { args: [[]], expected: false },
      { args: [[7, 7]], expected: true },
    ],
    hints: hints(
      "You only need to know whether a value has appeared before, not where.",
      "Use a set. If the current value is already in it, return true; otherwise add and continue. Average O(n) time, O(n) memory.",
      "seen = set()\nfor value in nums:\n    if value in seen: return True\n    seen.add(value)\nreturn False",
      "if value in seen:\n    return True\nseen.add(value)"
    ),
    solution: `def contains_duplicate(nums):
    seen = set()
    for value in nums:
        if value in seen:
            return True
        seen.add(value)
    return False`,
    visual: {
      engine: "hash",
      primary: "seen",
      ghostLabel: "Check the set before inserting the next value",
    },
  },
  {
    id: "first-unique-char",
    topicId: "hashing",
    title: "First Unique Character",
    difficulty: "easy",
    tags: ["hash-map", "strings", "counting"],
    prompt: [
      "Given a string, return the index of its first non-repeating character. If every character repeats, return <code>-1</code>.",
      "Two passes with a frequency map: count every character, then scan left to right for the first count equal to one.",
    ],
    constraints: ["0 ≤ s.length ≤ 200,000", "s contains lowercase English letters"],
    functionName: "first_unique_char",
    starter: makeStarter("first_unique_char", ["s"], [
      "# Build a frequency table for all characters first.",
    ]),
    tests: [
      { args: ["leetcode"], expected: 0 },
      { args: ["loveleetcode"], expected: 2 },
      { args: ["aabb"], expected: -1 },
      { args: ["z"], expected: 0 },
    ],
    hints: hints(
      "To know whether a character is unique, you need its total count before scanning for the first one.",
      "Count all characters in a dictionary, then scan indices in order and return the first with count one. Two linear passes.",
      "counts = {}\nfor char in s: counts[char] += 1\nfor i in range(len(s)):\n    if counts[s[i]] == 1: return i\nreturn -1",
      "if counts[s[i]] == 1:\n    return i"
    ),
    solution: `def first_unique_char(s):
    counts = {}
    for char in s:
        counts[char] = counts.get(char, 0) + 1
    for i in range(len(s)):
        if counts[s[i]] == 1:
            return i
    return -1`,
    visual: {
      engine: "hash",
      primary: "counts",
      ghostLabel: "If this character's count is one, you found the answer",
    },
  },
];

export const part2Meta = part2.map((problem) => ({
  id: problem.id,
  topicId: problem.topicId,
  examples: examplesFrom(problem.tests),
}));
