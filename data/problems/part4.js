import { examplesFrom, hints, makeStarter } from "./_helpers.js";

export const part4 = [
  {
    id: "can-jump",
    topicId: "greedy",
    title: "Jump Game",
    difficulty: "medium",
    tags: ["greedy", "arrays"],
    prompt: [
      "Each element in <code>nums</code> is the maximum jump length from that position. Starting at index 0, determine whether you can reach the last index.",
      "Track the furthest index reachable so far. Scan left to right; if the current index is beyond your reach, you are stuck. Otherwise extend the reach and continue.",
    ],
    constraints: ["1 ≤ nums.length ≤ 100,000", "0 ≤ nums[i] ≤ 100,000"],
    functionName: "can_jump",
    starter: makeStarter("can_jump", ["nums"], [
      "# Maintain the furthest reachable index.",
      "# If the scan passes that boundary, return immediately.",
    ]),
    tests: [
      { args: [[2, 3, 1, 1, 4]], expected: true },
      { args: [[3, 2, 1, 0, 4]], expected: false },
      { args: [[0]], expected: true },
      { args: [[0, 1]], expected: false },
      { args: [[2, 0, 0]], expected: true },
    ],
    hints: hints(
      "You do not need to decide exactly which jumps to take. What matters is whether any path reaches beyond the current gap?",
      "Greedily maintain the maximum reachable index. For every index i that is still reachable, update reach = max(reach, i + nums[i]). If you encounter i > reach before the end, fail.",
      "reach = 0\nfor i in range(len(nums)):\n    if i > reach: return False\n    reach = max(reach, i + nums[i])\nreturn True",
      "if i > reach:\n    return False\nreach = max(reach, i + nums[i])"
    ),
    solution: `def can_jump(nums):
    reach = 0
    for i in range(len(nums)):
        if i > reach:
            return False
        reach = max(reach, i + nums[i])
    return True`,
    visual: {
      engine: "array",
      primary: "nums",
      initial: [2, 3, 1, 1, 4],
      ghostLabel: "Extend the reachable boundary or get stuck",
    },
  },
  {
    id: "max-profit",
    topicId: "greedy",
    title: "Best Time to Buy and Sell Stock",
    difficulty: "easy",
    tags: ["greedy", "arrays", "running-minimum"],
    prompt: [
      "Given daily stock prices, return the maximum profit from one buy and one later sell. If no profit is possible, return <code>0</code>.",
      "While scanning, remember the cheapest price seen so far. At each day, the best sale today is price − minimum. Keep the largest such difference.",
    ],
    constraints: ["0 ≤ prices.length ≤ 100,000", "0 ≤ prices[i] ≤ 100,000"],
    functionName: "max_profit",
    starter: makeStarter("max_profit", ["prices"], [
      "# Track the minimum price seen so far.",
      "# Track the best profit possible on each day.",
    ]),
    tests: [
      { args: [[7, 1, 5, 3, 6, 4]], expected: 5 },
      { args: [[7, 6, 4, 3, 1]], expected: 0 },
      { args: [[1, 2]], expected: 1 },
      { args: [[]], expected: 0 },
    ],
    hints: hints(
      "You may only sell after buying. Which earlier price would make today the most profitable sale?",
      "Keep a running minimum and a running best profit. Each day, either update the minimum or compute profit = price − minimum and update the best. One pass, O(1) space.",
      "min_price = prices[0]\nbest = 0\nfor each later price:\n    min_price = min(min_price, price)\n    best = max(best, price - min_price)\nreturn best",
      "profit = prices[i] - min_price\nif profit > best:\n    best = profit"
    ),
    solution: `def max_profit(prices):
    if len(prices) == 0:
        return 0
    min_price = prices[0]
    best = 0
    for i in range(1, len(prices)):
        if prices[i] < min_price:
            min_price = prices[i]
        else:
            profit = prices[i] - min_price
            if profit > best:
                best = profit
    return best`,
    visual: {
      engine: "array",
      primary: "prices",
      initial: [7, 1, 5, 3, 6, 4],
      ghostLabel: "Remember the cheapest buy, sell only after it",
    },
  },
  {
    id: "climb-stairs",
    topicId: "dynamic-programming",
    title: "Climbing Stairs",
    difficulty: "easy",
    tags: ["dp", "1d-dp", "fibonacci"],
    prompt: [
      "You can climb 1 or 2 steps at a time. Given <code>n</code> steps, return how many distinct ways you can reach the top.",
      "The last move was either a 1-step or a 2-step. So ways(n) = ways(n−1) + ways(n−2) — the Fibonacci recurrence, computed bottom-up in an array.",
    ],
    constraints: ["1 ≤ n ≤ 45"],
    functionName: "climb_stairs",
    starter: makeStarter("climb_stairs", ["n"], [
      "# Set base cases for 1 and 2 steps.",
      "# Fill a dp array from small to large.",
    ]),
    tests: [
      { args: [1], expected: 1 },
      { args: [2], expected: 2 },
      { args: [3], expected: 3 },
      { args: [5], expected: 8 },
      { args: [10], expected: 89 },
    ],
    hints: hints(
      "How did you arrive at the top? Either from n−1 with a single step or from n−2 with a double step.",
      "Define dp[i] as the number of ways to reach step i. dp[1]=1, dp[2]=2, then dp[i]=dp[i−1]+dp[i−2]. Fill ascending.",
      "dp = [0] * (n + 1)\ndp[1] = 1\nif n >= 2: dp[2] = 2\nfor i in range(3, n + 1):\n    dp[i] = dp[i-1] + dp[i-2]\nreturn dp[n]",
      "for i in range(3, n + 1):\n    dp[i] = dp[i - 1] + dp[i - 2]"
    ),
    solution: `def climb_stairs(n):
    dp = [0] * (n + 1)
    dp[1] = 1
    if n >= 2:
        dp[2] = 2
    for i in range(3, n + 1):
        dp[i] = dp[i - 1] + dp[i - 2]
    return dp[n]`,
    visual: {
      engine: "dp",
      primary: "dp",
      ghostLabel: "Each step sums the two previous ways",
    },
  },
  {
    id: "coin-change",
    topicId: "dynamic-programming",
    title: "Coin Change",
    difficulty: "medium",
    tags: ["dp", "1d-dp", "unbounded-knapsack"],
    prompt: [
      "Given coin denominations and a target amount, return the fewest coins needed to make exactly that amount. If it is impossible, return <code>-1</code>.",
      "Build dp[value] = the fewest coins for that value. Initialize with a large sentinel, set dp[0]=0, and for each coin relax every reachable value. This is unbounded knapsack.",
    ],
    constraints: ["1 ≤ coins.length ≤ 12", "1 ≤ coins[i] ≤ 10,000", "0 ≤ amount ≤ 10,000"],
    functionName: "coin_change",
    starter: makeStarter("coin_change", ["coins", "amount"], [
      "# Use a sentinel larger than any possible coin count.",
      "# dp[value] can be improved by using each coin.",
    ]),
    tests: [
      { args: [[1, 2, 5], 11], expected: 3 },
      { args: [[2], 3], expected: -1 },
      { args: [[1], 0], expected: 0 },
      { args: [[1, 5, 6, 9], 11], expected: 2 },
    ],
    hints: hints(
      "Think about the last coin you use. If it has value c, the remaining problem is amount − c.",
      "Define dp[v] = minimum coins to make v. For every coin c ≤ v, dp[v] = min(dp[v], dp[v−c]+1). Fill v from small to large. If dp[amount] is still the sentinel, return −1.",
      "dp = [amount + 1] * (amount + 1)\ndp[0] = 0\nfor coin in coins:\n    for v from coin to amount:\n        dp[v] = min(dp[v], dp[v - coin] + 1)\nreturn dp[amount] if reachable else -1",
      "for value in range(coin, amount + 1):\n    dp[value] = min(dp[value], dp[value - coin] + 1)"
    ),
    solution: `def coin_change(coins, amount):
    dp = [amount + 1] * (amount + 1)
    dp[0] = 0
    for coin in coins:
        for value in range(coin, amount + 1):
            if dp[value - coin] + 1 < dp[value]:
                dp[value] = dp[value - coin] + 1
    if dp[amount] == amount + 1:
        return -1
    return dp[amount]`,
    visual: {
      engine: "dp",
      primary: "dp",
      ghostLabel: "Try adding this coin to a smaller solved amount",
    },
  },
  {
    id: "unique-paths",
    topicId: "dynamic-programming",
    title: "Unique Paths",
    difficulty: "medium",
    tags: ["dp", "2d-dp", "grid"],
    prompt: [
      "A robot starts at the top-left of an <code>rows × cols</code> grid and can move only right or down. Return the number of distinct paths to the bottom-right cell.",
      "To reach a cell, you must come from above or from the left. Fill the first row and column with ones, then sum the two neighbours for every other cell.",
    ],
    constraints: ["1 ≤ rows, cols ≤ 100"],
    functionName: "unique_paths",
    starter: makeStarter("unique_paths", ["rows", "cols"], [
      "# Allocate a rows × cols table.",
      "# Each interior cell is the sum of its top and left neighbours.",
    ]),
    tests: [
      { args: [3, 7], expected: 28 },
      { args: [3, 2], expected: 3 },
      { args: [1, 1], expected: 1 },
      { args: [4, 5], expected: 35 },
    ],
    hints: hints(
      "For any cell not on the top or left edge, which two cells could the robot have come from?",
      "Define dp[r][c] as the number of paths to that cell. First row and column are 1. Otherwise dp[r][c] = dp[r−1][c] + dp[r][c−1]. Fill row by row.",
      "dp = grid filled with 1\nfor r in range(1, rows):\n    for c in range(1, cols):\n        dp[r][c] = dp[r-1][c] + dp[r][c-1]\nreturn dp[rows-1][cols-1]",
      "for r in range(1, rows):\n    for c in range(1, cols):\n        dp[r][c] = dp[r - 1][c] + dp[r][c - 1]"
    ),
    solution: `def unique_paths(rows, cols):
    dp = []
    for r in range(rows):
        row = [1] * cols
        dp.append(row)
    for r in range(1, rows):
        for c in range(1, cols):
            dp[r][c] = dp[r - 1][c] + dp[r][c - 1]
    return dp[rows - 1][cols - 1]`,
    visual: {
      engine: "dp",
      primary: "dp",
      layout: "matrix",
      ghostLabel: "This cell adds its top and left neighbours",
    },
  },
  {
    id: "single-number",
    topicId: "bit-manipulation",
    title: "Single Number",
    difficulty: "easy",
    tags: ["bits", "xor", "arrays"],
    prompt: [
      "Every element in the list appears twice except for one. Find the unique element using linear time and constant extra space.",
      "XOR has two magic properties: x ^ x = 0 and x ^ 0 = x. XOR every value together; all pairs cancel and the lonely value remains.",
    ],
    constraints: ["1 ≤ nums.length ≤ 200,000", "Every value appears twice except one", "−1,000,000,000 ≤ nums[i] ≤ 1,000,000,000"],
    functionName: "single_number",
    starter: makeStarter("single_number", ["nums"], [
      "# Start with the identity value for XOR.",
      "# Fold every value into the running result.",
    ]),
    tests: [
      { args: [[2, 2, 1]], expected: 1 },
      { args: [[4, 1, 2, 1, 2]], expected: 4 },
      { args: [[1]], expected: 1 },
      { args: [[7, 3, 5, 3, 7]], expected: 5 },
    ],
    hints: hints(
      "A hash map counts values, but the problem asks for constant space. Find an operation where identical values cancel.",
      "XOR is associative and commutative. XORing all values cancels every duplicate pair, leaving the unique value. This is O(n) time, O(1) space.",
      "result = 0\nfor value in nums:\n    result = result ^ value\nreturn result",
      "result = 0\nfor value in nums:\n    result ^= value"
    ),
    solution: `def single_number(nums):
    result = 0
    for value in nums:
        result = result ^ value
    return result`,
    visual: {
      engine: "bit",
      primary: "result",
      initial: [4, 1, 2, 1, 2],
      ghostLabel: "XOR the next value; duplicate bits cancel",
    },
  },
  {
    id: "hamming-weight",
    topicId: "bit-manipulation",
    title: "Number of 1 Bits",
    difficulty: "easy",
    tags: ["bits", "counting"],
    prompt: [
      "Given a non-negative integer, return the number of set bits (1s) in its binary representation.",
      "Use Kernighan's trick: n & (n−1) clears the lowest set bit. Each application removes exactly one 1, so the loop runs once per set bit.",
    ],
    constraints: ["0 ≤ n ≤ 2³¹ − 1"],
    functionName: "hamming_weight",
    starter: makeStarter("hamming_weight", ["n"], [
      "# Count until n becomes zero.",
      "# Clear one set bit per iteration.",
    ]),
    tests: [
      { args: [11], expected: 3 },
      { args: [128], expected: 1 },
      { args: [0], expected: 0 },
      { args: [255], expected: 8 },
    ],
    hints: hints(
      "Shifting and testing the lowest bit works. Can you skip the zero bits entirely?",
      "The expression n & (n−1) removes the lowest set bit. Increment a counter each time and stop when n is zero. Time is O(number of 1 bits).",
      "count = 0\nwhile n:\n    n = n & (n - 1)\n    count += 1\nreturn count",
      "while n:\n    n = n & (n - 1)\n    count += 1"
    ),
    solution: `def hamming_weight(n):
    count = 0
    while n:
        n = n & (n - 1)
        count = count + 1
    return count`,
    visual: {
      engine: "bit",
      primary: "n",
      initial: [11],
      ghostLabel: "n & (n − 1) clears the lowest 1-bit",
    },
  },
  {
    id: "count-components",
    topicId: "advanced-structures",
    title: "Connected Components",
    difficulty: "medium",
    tags: ["union-find", "graphs", "disjoint-set"],
    prompt: [
      "There are <code>n</code> nodes labeled 0 to n−1 and a list of undirected edges. Return the number of connected components.",
      "Union-Find is built for this: start with n components, find the roots of each edge's endpoints, and union them when the roots differ. Each successful union reduces the component count by one.",
    ],
    constraints: ["1 ≤ n ≤ 100,000", "0 ≤ edges.length ≤ 100,000", "Each edge is [a, b] with 0 ≤ a, b < n"],
    functionName: "count_components",
    starter: makeStarter("count_components", ["n", "edges"], [
      "# Initialize parent[i] = i.",
      "# Use path compression in find and decrement the count on each merge.",
    ]),
    tests: [
      { args: [5, [[0, 1], [1, 2], [3, 4]]], expected: 2 },
      { args: [3, []], expected: 3 },
      { args: [4, [[0, 1], [2, 3], [1, 2]]], expected: 1 },
      { args: [1, []], expected: 1 },
    ],
    hints: hints(
      "Start by assuming every node is alone. Each edge can only reduce the number of groups if it joins different groups.",
      "Use Union-Find. find(x) walks parents to the root while compressing the path. union(a,b) links roots and decreases the group count. Iterate edges and return the count.",
      "parent = [0..n-1]\ncount = n\ndef find(x): root with path compression\nfor a, b in edges:\n    if find(a) != find(b): parent[root_b] = root_a; count -= 1\nreturn count",
      "def find(x):\n    while parent[x] != x:\n        parent[x] = parent[parent[x]]\n        x = parent[x]\n    return x"
    ),
    solution: `def count_components(n, edges):
    parent = list(range(n))
    rank = [0] * n
    count = n

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for i in range(len(edges)):
        a = edges[i][0]
        b = edges[i][1]
        root_a = find(a)
        root_b = find(b)
        if root_a != root_b:
            if rank[root_a] < rank[root_b]:
                root_a, root_b = root_b, root_a
            parent[root_b] = root_a
            if rank[root_a] == rank[root_b]:
                rank[root_a] = rank[root_a] + 1
            count = count - 1
    return count`,
    visual: {
      engine: "array",
      primary: "parent",
      initial: [0, 1, 2, 3, 4],
      ghostLabel: "Point the second root at the first to merge groups",
    },
  },
  {
    id: "words-with-prefix",
    topicId: "advanced-structures",
    title: "Words With Prefix",
    difficulty: "easy",
    tags: ["trie", "strings", "prefix"],
    prompt: [
      "Given a list of words and a prefix, return every word that starts with that prefix, preserving input order.",
      "A scan is fine for this small exercise. For very large dictionaries, a trie would walk one edge per prefix character and collect the subtree beneath the prefix node.",
    ],
    constraints: ["0 ≤ words.length ≤ 10,000", "0 ≤ prefix.length ≤ 100", "Words contain lowercase letters"],
    functionName: "words_with_prefix",
    starter: makeStarter("words_with_prefix", ["words", "prefix"], [
      "# Check each word's beginning against the prefix.",
    ]),
    tests: [
      {
        args: [["apple", "app", "apricot", "banana"], "ap"],
        expected: ["apple", "app", "apricot"],
      },
      { args: [["apple", "app", "apricot", "banana"], "ban"], expected: ["banana"] },
      { args: [["a", "b"], "z"], expected: [] },
      { args: [["a", "ab"], ""], expected: ["a", "ab"] },
    ],
    hints: hints(
      "A string starts with a prefix when its first characters match exactly. What built-in method expresses that?",
      "Loop over the words and keep those for which word.startswith(prefix). Input order is preserved. A trie improves it when there are many queries.",
      "result = []\nfor word in words:\n    if word starts with prefix: append word\nreturn result",
      "if word.startswith(prefix):\n    result.append(word)"
    ),
    solution: `def words_with_prefix(words, prefix):
    result = []
    for word in words:
        if word.startswith(prefix):
            result.append(word)
    return result`,
    visual: {
      engine: "array",
      primary: "result",
      ghostLabel: "Keep only words whose first characters match",
    },
  },
];

export const part4Meta = part4.map((problem) => ({
  id: problem.id,
  topicId: problem.topicId,
  examples: examplesFrom(problem.tests),
}));
