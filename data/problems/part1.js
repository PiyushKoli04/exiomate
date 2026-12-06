import { examplesFrom, hints, makeStarter } from "./_helpers.js";

export const part1 = [
  {
    id: "sum-first-n",
    topicId: "foundations",
    title: "Sum of First N Numbers",
    difficulty: "easy",
    tags: ["loops", "accumulator"],
    prompt: [
      "Given a non-negative integer <code>n</code>, return the sum of all integers from <code>1</code> through <code>n</code> inclusive.",
      "This is your first state-machine exercise: create an accumulator, update it inside a loop, then return it. Watch the execution flow to see every update.",
    ],
    constraints: ["0 ≤ n ≤ 10,000", "n is an integer"],
    functionName: "sum_first_n",
    starter: makeStarter("sum_first_n", ["n"], [
      "# Create a total, loop from 1 to n, and add each value.",
    ]),
    tests: [
      { args: [1], expected: 1 },
      { args: [5], expected: 15 },
      { args: [10], expected: 55 },
      { args: [0], expected: 0 },
    ],
    hints: hints(
      "You need somewhere to keep a running total before the loop starts.",
      "Use a single accumulator and add each number as the loop visits it. This makes one pass, O(n).",
      "total = 0\nfor each i from 1 through n:\n    total = total + i\nreturn total",
      "total = 0\nfor i in range(1, n + 1):\n    total += i\nreturn total"
    ),
    solution: `def sum_first_n(n):
    total = 0
    for i in range(1, n + 1):
        total = total + i
    return total`,
    visual: { engine: "flow", primary: "total", ghostLabel: "Add the next value to total" },
  },
  {
    id: "count-evens",
    topicId: "foundations",
    title: "Count the Evens",
    difficulty: "easy",
    tags: ["arrays", "loops", "modulo"],
    prompt: [
      "Given a list of integers, return how many of them are even.",
      "Use the modulo operator to inspect the last bit of information you need: a number is even exactly when <code>value % 2 == 0</code>.",
    ],
    constraints: ["0 ≤ nums.length ≤ 10,000", "−10,000 ≤ nums[i] ≤ 10,000"],
    functionName: "count_evens",
    starter: makeStarter("count_evens", ["nums"], [
      "# Initialize a counter and inspect each value.",
    ]),
    tests: [
      { args: [[2, 4, 1, 7, 8]], expected: 3 },
      { args: [[]], expected: 0 },
      { args: [[1, 3, 5]], expected: 0 },
      { args: [[-2, 0, 6]], expected: 3 },
    ],
    hints: hints(
      "You only need one number at a time. Start the count at zero.",
      "A modulo check tells you whether a value is divisible by two. Increment only when it is.",
      "count = 0\nfor value in nums:\n    if value % 2 == 0:\n        count += 1\nreturn count",
      "for value in nums:\n    if value % 2 == 0:\n        count += 1"
    ),
    solution: `def count_evens(nums):
    count = 0
    for value in nums:
        if value % 2 == 0:
            count = count + 1
    return count`,
    visual: {
      engine: "array",
      primary: "nums",
      initial: [2, 4, 1, 7, 8],
      ghostLabel: "Inspect each value and count the even ones",
    },
  },
  {
    id: "count-operations",
    topicId: "complexity",
    title: "Count the Operations",
    difficulty: "easy",
    tags: ["complexity", "nested-loops"],
    prompt: [
      "Consider this nested loop:",
      "<pre><code>operations = 0\nfor i in range(n):\n    for j in range(n):\n        operations = operations + 1</code></pre>",
      "Return the final value of <code>operations</code> for a given non-negative <code>n</code>. Then ask yourself: what complexity class does this loop structure represent?",
    ],
    constraints: ["0 ≤ n ≤ 1,000", "Return an integer"],
    functionName: "count_operations",
    starter: makeStarter("count_operations", ["n"], [
      "# Either simulate the loop or reason about how many iterations occur.",
    ]),
    tests: [
      { args: [0], expected: 0 },
      { args: [1], expected: 1 },
      { args: [3], expected: 9 },
      { args: [5], expected: 25 },
    ],
    hints: hints(
      "The outer loop runs n times. For every outer iteration, how many times does the inner loop run?",
      "Nested loops with the same bound multiply. The total is n × n, which is O(n²).",
      "total = 0\nfor i in range(n):\n    for j in range(n):\n        total += 1\nreturn total",
      "return n * n"
    ),
    solution: `def count_operations(n):
    operations = 0
    for i in range(n):
        for j in range(n):
            operations = operations + 1
    return operations`,
    visual: { engine: "flow", primary: "operations", ghostLabel: "Both loop counters advance together" },
  },
  {
    id: "is-power-of-two",
    topicId: "complexity",
    title: "Power of Two",
    difficulty: "easy",
    tags: ["math", "loops", "complexity"],
    prompt: [
      "Return <code>true</code> if <code>n</code> is a power of two, otherwise return <code>false</code>.",
      "A power of two can be divided by two repeatedly until it becomes one. Numbers that are not powers of two leave a remainder at some point. Measure how quickly the remaining problem shrinks.",
    ],
    constraints: ["−2,000,000,000 ≤ n ≤ 2,000,000,000"],
    functionName: "is_power_of_two",
    starter: makeStarter("is_power_of_two", ["n"], [
      "# Rule out non-positive values first.",
      "# Repeatedly divide by two while it is even.",
    ]),
    tests: [
      { args: [1], expected: true },
      { args: [2], expected: true },
      { args: [16], expected: true },
      { args: [3], expected: false },
      { args: [0], expected: false },
    ],
    hints: hints(
      "Powers of two are positive. What is the smallest power of two?",
      "Repeatedly halve n while it is divisible by two. At the end, n must be exactly one. This is O(log n).",
      "if n <= 0: return False\nwhile n % 2 == 0:\n    n = n // 2\nreturn n == 1",
      "while n % 2 == 0:\n    n = n // 2\nreturn n == 1"
    ),
    solution: `def is_power_of_two(n):
    if n <= 0:
        return False
    while n % 2 == 0:
        n = n // 2
    return n == 1`,
    visual: { engine: "flow", primary: "n", ghostLabel: "Halve n again" },
  },
  {
    id: "two-sum",
    topicId: "arrays-strings",
    title: "Two Sum",
    difficulty: "easy",
    tags: ["arrays", "hash-map"],
    prompt: [
      "Given an array of integers <code>nums</code> and an integer <code>target</code>, return the indices of the two numbers that add up to <code>target</code>.",
      "Each input has exactly one solution, and you may not use the same element twice. You may return the indices in any order, but this version expects ascending order.",
    ],
    constraints: ["2 ≤ nums.length ≤ 10,000", "Exactly one valid pair exists", "−1,000,000,000 ≤ nums[i], target ≤ 1,000,000,000"],
    functionName: "two_sum",
    starter: makeStarter("two_sum", ["nums", "target"], [
      "# For each value, what value would you need to have seen already?",
    ]),
    tests: [
      { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { args: [[3, 2, 4], 6], expected: [1, 2] },
      { args: [[3, 3], 6], expected: [0, 1] },
      { args: [[-1, -2, -3, -4, -5], -8], expected: [2, 4] },
    ],
    hints: hints(
      "Instead of looking forward for a partner, look backward at what you have already seen.",
      "Store each value with its index in a dictionary. Before inserting the current value, check whether target − nums[i] is already there. This is one pass.",
      "seen = {}\nfor i in range(len(nums)):\n    needed = target - nums[i]\n    if needed in seen: return [seen[needed], i]\n    seen[nums[i]] = i",
      "needed = target - nums[i]\nif needed in seen:\n    return [seen[needed], i]"
    ),
    solution: `def two_sum(nums, target):
    seen = {}
    for i in range(len(nums)):
        needed = target - nums[i]
        if needed in seen:
            return [seen[needed], i]
        seen[nums[i]] = i
    return []`,
    visual: {
      engine: "array",
      primary: "nums",
      initial: [2, 7, 11, 15],
      ghostLabel: "Check whether target − current value has been seen",
    },
  },
  {
    id: "reverse-string",
    topicId: "arrays-strings",
    title: "Reverse String In Place",
    difficulty: "easy",
    tags: ["arrays", "two-pointers", "strings"],
    prompt: [
      "Given a list of characters, reverse the list in place and return it. Do not allocate another list.",
      "Place one pointer at each end and swap inward. Every character is visited at most once.",
    ],
    constraints: ["0 ≤ s.length ≤ 100,000", "s contains printable characters"],
    functionName: "reverse_string",
    starter: makeStarter("reverse_string", ["s"], [
      "# Use two indices and a tuple swap.",
    ]),
    tests: [
      { args: [["h", "e", "l", "l", "o"]], expected: ["o", "l", "l", "e", "h"] },
      { args: [["H", "a", "n", "n", "a", "h"]], expected: ["h", "a", "n", "n", "a", "H"] },
      { args: [[]], expected: [] },
      { args: [["x"]], expected: ["x"] },
    ],
    hints: hints(
      "You do not need to move every character to the front, one at a time. Two characters can trade places.",
      "Use a left pointer at 0 and a right pointer at the end. Swap, then move both inward. Stop when they meet or cross.",
      "left = 0\nright = len(s) - 1\nwhile left < right:\n    swap s[left], s[right]\n    left += 1\n    right -= 1\nreturn s",
      "while left < right:\n    s[left], s[right] = s[right], s[left]\n    left += 1\n    right -= 1"
    ),
    solution: `def reverse_string(s):
    left = 0
    right = len(s) - 1
    while left < right:
        s[left], s[right] = s[right], s[left]
        left = left + 1
        right = right - 1
    return s`,
    visual: {
      engine: "array",
      primary: "s",
      initial: ["h", "e", "l", "l", "o"],
      ghostLabel: "Swap the two outer characters, then move inward",
    },
  },
  {
    id: "max-subarray",
    topicId: "arrays-strings",
    title: "Maximum Subarray",
    difficulty: "medium",
    tags: ["arrays", "kadane", "greedy"],
    prompt: [
      "Given a non-empty integer array <code>nums</code>, find the contiguous subarray with the largest sum and return that sum.",
      "At each position decide: extend the previous subarray, or start fresh with the current value? Keep the best answer seen so far. This is Kadane's algorithm.",
    ],
    constraints: ["1 ≤ nums.length ≤ 100,000", "−10,000 ≤ nums[i] ≤ 10,000"],
    functionName: "max_subarray",
    starter: makeStarter("max_subarray", ["nums"], [
      "# Track the best sum ending at the current position.",
      "# Also track the best sum seen anywhere so far.",
    ]),
    tests: [
      { args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { args: [[1]], expected: 1 },
      { args: [[5, 4, -1, 7, 8]], expected: 23 },
      { args: [[-3, -1, -2]], expected: -1 },
    ],
    hints: hints(
      "A negative prefix can only hurt you. Sometimes the best move is to abandon everything before the current element.",
      "Maintain current = max(value, current + value) and best = max(best, current). This is a one-pass greedy/DP hybrid.",
      "current = nums[0]\nbest = nums[0]\nfor each value after the first:\n    current = max(value, current + value)\n    best = max(best, current)\nreturn best",
      "current = max(value, current + value)\nbest = max(best, current)"
    ),
    solution: `def max_subarray(nums):
    best = nums[0]
    current = nums[0]
    for value in nums[1:]:
        current = max(value, current + value)
        best = max(best, current)
    return best`,
    visual: {
      engine: "array",
      primary: "nums",
      initial: [-2, 1, -3, 4, -1, 2, 1, -5, 4],
      ghostLabel: "Compare extending the window versus starting fresh",
    },
  },
  {
    id: "reverse-list",
    topicId: "linked-lists",
    title: "Reverse the Links",
    difficulty: "easy",
    tags: ["linked-list", "pointers"],
    prompt: [
      "A linked list is provided as a list of values. Reverse the order of the nodes and return the resulting values.",
      "For this visual exercise the nodes are stored contiguously, but imagine each index as a node pointing to the next. The pointer discipline is the same: save what comes next before rewiring.",
    ],
    constraints: ["0 ≤ values.length ≤ 100,000"],
    functionName: "reverse_list",
    starter: makeStarter("reverse_list", ["values"], [
      "# Two pointers can reverse the node order in place.",
    ]),
    tests: [
      { args: [[1, 2, 3, 4, 5]], expected: [5, 4, 3, 2, 1] },
      { args: [[1, 2]], expected: [2, 1] },
      { args: [[]], expected: [] },
      { args: [[7]], expected: [7] },
    ],
    hints: hints(
      "The first node should eventually point to nothing, and the last node should become the head.",
      "Swap values from the outside inward, or conceptually walk the list while keeping previous, current, and next references. Both achieve O(n).",
      "left = 0\nright = len(values) - 1\nwhile left < right:\n    swap values[left], values[right]\n    left += 1\n    right -= 1\nreturn values",
      "values[left], values[right] = values[right], values[left]\nleft += 1\nright -= 1"
    ),
    solution: `def reverse_list(values):
    left = 0
    right = len(values) - 1
    while left < right:
        values[left], values[right] = values[right], values[left]
        left = left + 1
        right = right - 1
    return values`,
    visual: {
      engine: "linked-list",
      primary: "values",
      initial: [1, 2, 3, 4, 5],
      ghostLabel: "Rewire the outer nodes first, then walk inward",
    },
  },
  {
    id: "merge-two-lists",
    topicId: "linked-lists",
    title: "Merge Two Sorted Lists",
    difficulty: "easy",
    tags: ["linked-list", "two-pointers", "merge"],
    prompt: [
      "You are given two sorted lists of values. Merge them into one sorted list and return it.",
      "Think of each list as a linked chain. Keep a pointer at the head of each chain, always take the smaller value, and advance that chain. A dummy head would remove the empty-result special case in a real linked list.",
    ],
    constraints: ["0 ≤ a.length, b.length ≤ 50,000", "Both lists are sorted in non-decreasing order"],
    functionName: "merge_two_lists",
    starter: makeStarter("merge_two_lists", ["a", "b"], [
      "# Compare the current heads, append the smaller, and advance.",
      "# Drain whichever list still has nodes.",
    ]),
    tests: [
      { args: [[1, 2, 4], [1, 3, 4]], expected: [1, 1, 2, 3, 4, 4] },
      { args: [[], []], expected: [] },
      { args: [[], [0]], expected: [0] },
      { args: [[1, 5, 9], [2, 6]], expected: [1, 2, 5, 6, 9] },
    ],
    hints: hints(
      "Do not re-sort the merged result. Both lists already have their nodes in order — exploit that.",
      "Use two indices i and j. Append the smaller head and advance only that index. After one list is exhausted, append the remainder of the other.",
      "merged = []\ni = 0; j = 0\nwhile both lists have values:\n    append smaller of a[i], b[j]\nappend remaining values\nreturn merged",
      "if a[i] <= b[j]:\n    merged.append(a[i])\n    i += 1\nelse:\n    merged.append(b[j])\n    j += 1"
    ),
    solution: `def merge_two_lists(a, b):
    merged = []
    i = 0
    j = 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            merged.append(a[i])
            i = i + 1
        else:
            merged.append(b[j])
            j = j + 1
    while i < len(a):
        merged.append(a[i])
        i = i + 1
    while j < len(b):
        merged.append(b[j])
        j = j + 1
    return merged`,
    visual: {
      engine: "linked-list",
      primary: "merged",
      initial: [1, 2, 4],
      ghostLabel: "Compare the two heads, then take the smaller one",
    },
  },
];

export const part1Meta = part1.map((problem) => ({
  id: problem.id,
  topicId: problem.topicId,
  examples: examplesFrom(problem.tests),
}));
