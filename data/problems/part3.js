import { examplesFrom, hints, makeStarter } from "./_helpers.js";

export const part3 = [
  {
    id: "max-depth",
    topicId: "trees",
    title: "Maximum Depth of a Binary Tree",
    difficulty: "easy",
    tags: ["tree", "recursion", "dfs"],
    prompt: [
      "A binary tree is given in level-order form, where <code>None</code> marks a missing child. Return the tree's maximum depth — the number of nodes on the longest path from root to leaf.",
      "Use the children of the node at index <code>i</code>: left lives at <code>2i + 1</code>, right at <code>2i + 2</code>. The depth is one plus the larger child depth.",
    ],
    constraints: ["0 ≤ tree.length ≤ 100,000", "Values are integers; missing nodes are None"],
    functionName: "max_depth",
    starter: makeStarter("max_depth", ["tree"], [
      "# Use a helper that takes a level-order index.",
      "# A missing or out-of-range node contributes depth 0.",
    ]),
    tests: [
      { args: [[3, 9, 20, null, null, 15, 7]], expected: 3 },
      { args: [[1, null, 2]], expected: 2 },
      { args: [[]], expected: 0 },
      { args: [[0]], expected: 1 },
      { args: [[1, 2, 3, 4, null, null, 5, 6]], expected: 4 },
    ],
    hints: hints(
      "The depth of an empty tree is zero. The depth of a non-empty tree is one plus the deeper of its two subtrees.",
      "Recursion maps directly: compute the height of the left child, then the right child, and return 1 + max(left, right). The level-order array is your storage layout.",
      "def h(i):\n    if i out of range or tree[i] is None: return 0\n    return 1 + max(h(2i+1), h(2i+2))\nreturn h(0)",
      "left = visit(index * 2 + 1)\nright = visit(index * 2 + 2)\nreturn 1 + max(left, right)"
    ),
    solution: `def max_depth(tree):
    def visit(index):
        if index >= len(tree) or tree[index] is None:
            return 0
        left = visit(index * 2 + 1)
        right = visit(index * 2 + 2)
        return 1 + max(left, right)

    return visit(0)`,
    visual: {
      engine: "tree",
      primary: "tree",
      initial: [3, 9, 20, null, null, 15, 7],
      ghostLabel: "Visit both children before returning the parent's height",
    },
  },
  {
    id: "level-order",
    topicId: "trees",
    title: "Level Order Traversal",
    difficulty: "medium",
    tags: ["tree", "bfs", "queue"],
    prompt: [
      "Given a binary tree in level-order form, return the values visited breadth-first, left to right, omitting missing nodes.",
      "Use a queue of node indices. Dequeue an index, append its value, then enqueue its children. A queue is what guarantees all nodes at depth d are processed before depth d+1.",
    ],
    constraints: ["0 ≤ tree.length ≤ 100,000", "Missing nodes are None"],
    functionName: "level_order",
    starter: makeStarter("level_order", ["tree"], [
      "# Import deque or use a list with a head index.",
      "# Enqueue child indices only for nodes that exist.",
    ]),
    tests: [
      { args: [[3, 9, 20, null, null, 15, 7]], expected: [3, 9, 20, 15, 7] },
      { args: [[1]], expected: [1] },
      { args: [[]], expected: [] },
      { args: [[1, 2, 3, 4, null, null, 5]], expected: [1, 2, 3, 4, 5] },
    ],
    hints: hints(
      "Depth-first would go all the way down one side. Which order of processing visits an entire level before going deeper?",
      "Breadth-first search uses a FIFO queue. Seed it with the root index; for each dequeued index, append the value and enqueue existing children. O(n).",
      "if tree is empty: return []\nqueue = deque([0])\nresult = []\nwhile queue:\n    index = queue.popleft()\n    if index valid and value not None:\n        append value\n        enqueue children\nreturn result",
      "index = queue.popleft()\nif index < len(tree) and tree[index] is not None:\n    result.append(tree[index])\n    queue.append(index * 2 + 1)\n    queue.append(index * 2 + 2)"
    ),
    solution: `from collections import deque

def level_order(tree):
    if len(tree) == 0 or tree[0] is None:
        return []
    queue = deque([0])
    result = []
    while queue:
        index = queue.popleft()
        if index < len(tree) and tree[index] is not None:
            result.append(tree[index])
            queue.append(index * 2 + 1)
            queue.append(index * 2 + 2)
    return result`,
    visual: {
      engine: "tree",
      primary: "tree",
      initial: [3, 9, 20, null, null, 15, 7],
      ghostLabel: "Process this level before enqueuing the next one",
    },
  },
  {
    id: "kth-largest",
    topicId: "heaps",
    title: "Kth Largest Element",
    difficulty: "medium",
    tags: ["heap", "priority-queue", "arrays"],
    prompt: [
      "Return the kth largest element in an unsorted list. Note that it is the kth largest in sorted order, not the kth distinct element.",
      "Keep a min-heap of exactly the k largest values seen so far. The smallest of those k is the root — the answer after the full scan. This runs in O(n log k).",
    ],
    constraints: ["1 ≤ k ≤ nums.length ≤ 100,000", "−10,000 ≤ nums[i] ≤ 10,000"],
    functionName: "kth_largest",
    starter: makeStarter("kth_largest", ["nums", "k"], [
      "# import heapq. Python's heapq is a min-heap.",
      "# Keep the heap size at most k.",
    ]),
    tests: [
      { args: [[3, 2, 1, 5, 6, 4], 2], expected: 5 },
      { args: [[3, 2, 3, 1, 2, 4, 5, 5, 6], 4], expected: 4 },
      { args: [[1], 1], expected: 1 },
      { args: [[-1, -2], 2], expected: -2 },
    ],
    hints: hints(
      "Sorting works, but can you avoid keeping all n elements ordered when you only need k of them?",
      "Maintain a min-heap of size k. Push each value; when the heap grows beyond k, pop the smallest. The root is then the kth largest overall.",
      "heap = []\nfor value in nums:\n    heappush(heap, value)\n    if len(heap) > k: heappop(heap)\nreturn heap[0]",
      "heapq.heappush(heap, value)\nif len(heap) > k:\n    heapq.heappop(heap)"
    ),
    solution: `import heapq

def kth_largest(nums, k):
    heap = []
    for value in nums:
        heapq.heappush(heap, value)
        if len(heap) > k:
            heapq.heappop(heap)
    return heap[0]`,
    visual: {
      engine: "tree",
      layout: "heap",
      primary: "heap",
      ghostLabel: "Keep only the k strongest candidates; evict the root",
    },
  },
  {
    id: "last-stone-weight",
    topicId: "heaps",
    title: "Last Stone Weight",
    difficulty: "easy",
    tags: ["heap", "priority-queue", "simulation"],
    prompt: [
      "You have stones with weights. Repeatedly smash the two heaviest stones together: if they differ, the remainder becomes a new stone; if equal, both vanish. Return the weight of the last stone, or <code>0</code> if none remain.",
      "You need repeated access to the two largest values — exactly what a max-heap provides. Python ships a min-heap, so push negated weights.",
    ],
    constraints: ["0 ≤ stones.length ≤ 1,000", "1 ≤ stones[i] ≤ 1,000"],
    functionName: "last_stone_weight",
    starter: makeStarter("last_stone_weight", ["stones"], [
      "# Build a max-heap by storing negative values.",
      "# Keep smashing until at most one stone remains.",
    ]),
    tests: [
      { args: [[2, 7, 4, 1, 8, 1]], expected: 1 },
      { args: [[1]], expected: 1 },
      { args: [[2, 2]], expected: 0 },
      { args: [[10, 4, 2]], expected: 4 },
    ],
    hints: hints(
      "You repeatedly need the two largest stones. Sorting once is not enough because new stones appear.",
      "Use a max-heap. Pop the two largest; if unequal, push their difference. Python's heapq is a min-heap, so store negatives and negate when reading.",
      "heap = [negate each stone]\nwhile len(heap) > 1:\n    a = -heappop(heap)\n    b = -heappop(heap)\n    if a != b: heappush(heap, -(a - b))\nreturn 0 if empty else -heap[0]",
      "a = -heapq.heappop(heap)\nb = -heapq.heappop(heap)\nif a != b:\n    heapq.heappush(heap, -(a - b))"
    ),
    solution: `import heapq

def last_stone_weight(stones):
    heap = []
    for value in stones:
        heapq.heappush(heap, -value)
    while len(heap) > 1:
        a = -heapq.heappop(heap)
        b = -heapq.heappop(heap)
        if a != b:
            heapq.heappush(heap, -(a - b))
    if len(heap) == 0:
        return 0
    return -heap[0]`,
    visual: {
      engine: "tree",
      layout: "heap",
      primary: "heap",
      ghostLabel: "Smash the two largest stones, then re-heapify",
    },
  },
  {
    id: "bfs-order",
    topicId: "graphs",
    title: "Breadth-First Traversal",
    difficulty: "medium",
    tags: ["graph", "bfs", "queue"],
    prompt: [
      "Given a graph as an adjacency list and a start node, return the node values in breadth-first order.",
      "Use a queue and a visited set. Mark a node visited when it is first discovered so that no node is enqueued twice.",
    ],
    constraints: ["0 ≤ graph.length ≤ 10,000", "0 ≤ start (unless graph is empty)", "The graph may be disconnected"],
    functionName: "bfs_order",
    starter: makeStarter("bfs_order", ["graph", "start"], [
      "# Guard against an empty graph or invalid start.",
      "# Mark visited before enqueuing a neighbour.",
    ]),
    tests: [
      {
        args: [[[1, 2], [0, 3], [0, 3, 4], [1, 2, 4], [2, 3]], 0],
        expected: [0, 1, 2, 3, 4],
      },
      { args: [[[1], [0, 2], [1, 3], [2]], 0], expected: [0, 1, 2, 3] },
      { args: [[[]], 0], expected: [0] },
      { args: [[[1], [0], [3], [2]], 0], expected: [0, 1] },
      { args: [[], 0], expected: [] },
    ],
    hints: hints(
      "Which node should be visited next: the most recently discovered or the earliest discovered? BFS means earliest.",
      "Use collections.deque. Initialize it with the start, mark it visited, then repeatedly popleft, append it to the order, and enqueue unvisited neighbours.",
      "if graph empty or start invalid: return []\nqueue = deque([start])\nvisited = {start}\norder = []\nwhile queue:\n    node = queue.popleft()\n    order.append(node)\n    for neighbour: if new: mark and enqueue\nreturn order",
      "node = queue.popleft()\norder.append(node)\nfor neighbor in graph[node]:\n    if neighbor not in visited:\n        visited.add(neighbor)\n        queue.append(neighbor)"
    ),
    solution: `from collections import deque

def bfs_order(graph, start):
    if len(graph) == 0 or start < 0 or start >= len(graph):
        return []
    queue = deque([start])
    visited = set()
    visited.add(start)
    order = []
    while queue:
        node = queue.popleft()
        order.append(node)
        for neighbor in graph[node]:
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append(neighbor)
    return order`,
    visual: {
      engine: "graph",
      primary: "queue",
      initialGraph: {
        nodes: [0, 1, 2, 3, 4],
        edges: [
          [0, 1],
          [0, 2],
          [1, 3],
          [2, 3],
          [2, 4],
          [3, 4],
        ],
      },
      ghostLabel: "Dequeue the oldest node, then enqueue its unvisited neighbours",
    },
  },
  {
    id: "dfs-order",
    topicId: "graphs",
    title: "Depth-First Traversal",
    difficulty: "medium",
    tags: ["graph", "dfs", "recursion"],
    prompt: [
      "Given a graph as an adjacency list and a start node, return the node values in depth-first preorder.",
      "Recursively visit a node, mark it seen, append it to the result, then dive into each neighbour. Unlike BFS, discovery follows one path as far as possible before backtracking.",
    ],
    constraints: ["0 ≤ graph.length ≤ 10,000", "The graph may be disconnected"],
    functionName: "dfs_order",
    starter: makeStarter("dfs_order", ["graph", "start"], [
      "# Track visited nodes with a set.",
      "# Append the result before exploring neighbours.",
    ]),
    tests: [
      {
        args: [[[1, 2], [0, 3], [0, 3, 4], [1, 2, 4], [2, 3]], 0],
        expected: [0, 1, 3, 2, 4],
      },
      { args: [[[1], [0, 2], [1, 3], [2]], 0], expected: [0, 1, 2, 3] },
      { args: [[[1], [0], [3], [2]], 0], expected: [0, 1] },
      { args: [[[]], 0], expected: [0] },
    ],
    hints: hints(
      "Depth-first explores a neighbour immediately instead of waiting for the rest of the current level.",
      "Use recursive DFS with a visited set. Append the node when you first enter it, then recurse into every unvisited neighbour. O(V + E).",
      "visited = set()\norder = []\ndef visit(node):\n    if node in visited: return\n    visited.add(node)\n    order.append(node)\n    for neighbor in graph[node]: visit(neighbor)\nvisit(start)\nreturn order",
      "def visit(node):\n    if node in visited:\n        return\n    visited.add(node)\n    order.append(node)\n    for neighbor in graph[node]:\n        visit(neighbor)"
    ),
    solution: `def dfs_order(graph, start):
    if len(graph) == 0 or start < 0 or start >= len(graph):
        return []
    visited = set()
    order = []

    def visit(node):
        if node in visited:
            return
        visited.add(node)
        order.append(node)
        for neighbor in graph[node]:
            visit(neighbor)

    visit(start)
    return order`,
    visual: {
      engine: "graph",
      primary: "visited",
      initialGraph: {
        nodes: [0, 1, 2, 3, 4],
        edges: [
          [0, 1],
          [0, 2],
          [1, 3],
          [2, 3],
          [2, 4],
          [3, 4],
        ],
      },
      ghostLabel: "Dive as deep as possible before backtracking",
    },
  },
  {
    id: "fibonacci",
    topicId: "recursion-backtracking",
    title: "Fibonacci Number",
    difficulty: "easy",
    tags: ["recursion", "memoization"],
    prompt: [
      "Return the nth Fibonacci number, where F(0)=0, F(1)=1, and each subsequent value is the sum of the previous two.",
      "Write the recursive definition directly: solve n−1, solve n−2, add. Then observe how many frames the call stack needs — and how many identical subproblems repeat.",
    ],
    constraints: ["0 ≤ n ≤ 30", "The naive recursion is intentionally exponential"],
    functionName: "fibonacci",
    starter: makeStarter("fibonacci", ["n"], [
      "# Base cases: n is 0 or 1.",
      "# Return the sum of the two smaller calls.",
    ]),
    tests: [
      { args: [0], expected: 0 },
      { args: [1], expected: 1 },
      { args: [6], expected: 8 },
      { args: [10], expected: 55 },
    ],
    hints: hints(
      "You already know the answer for 0 and 1. How can you express the answer for n using smaller versions?",
      "Direct recursion mirrors the definition. This is O(2ⁿ) without memoization because fib(n−2) repeats work already done by fib(n−1).",
      "if n <= 1: return n\nreturn fib(n - 1) + fib(n - 2)",
      "if n <= 1:\n    return n\nreturn fibonacci(n - 1) + fibonacci(n - 2)"
    ),
    solution: `def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n - 1) + fibonacci(n - 2)`,
    visual: { engine: "recursion", primary: "result", ghostLabel: "Each call waits for both smaller calls to return" },
  },
  {
    id: "subsets",
    topicId: "recursion-backtracking",
    title: "All Subsets (Power Set)",
    difficulty: "medium",
    tags: ["backtracking", "recursion", "subsets"],
    prompt: [
      "Given a list of distinct integers, return all possible subsets in any order.",
      "At each index make a binary choice: include the value or skip it. Add a snapshot of the current path when every index has been decided. Remember to un-choose after exploring the include branch.",
    ],
    constraints: ["0 ≤ nums.length ≤ 10", "All values are distinct"],
    functionName: "subsets",
    starter: makeStarter("subsets", ["nums"], [
      "# Use a shared path list and a recursive choose/undo function.",
      "# Save a copy of path, not the path itself.",
    ]),
    tests: [
      {
        args: [[1, 2, 3]],
        expected: [[1, 2, 3], [1, 2], [1, 3], [1], [2, 3], [2], [3], []],
        note: "Order does not matter.",
      },
      { args: [[0]], expected: [[0], []], note: "Order does not matter." },
      { args: [[1, 2]], expected: [[1, 2], [1], [2], []], note: "Order does not matter." },
      { args: [[]], expected: [[]] },
    ],
    check: "unordered",
    hints: hints(
      "Every subset is a sequence of decisions: for each number, include it or do not.",
      "Backtrack over indices. Choose nums[index], recurse, then pop it before exploring the skip branch. When index reaches the end, append path[:] to the result.",
      "def explore(index):\n    if index == len(nums): result.append(path[:]); return\n    path.append(nums[index])\n    explore(index + 1)\n    path.pop()\n    explore(index + 1)",
      "path.append(nums[index])\nexplore(index + 1)\npath.pop()\nexplore(index + 1)"
    ),
    solution: `def subsets(nums):
    result = []
    path = []

    def explore(index):
        if index == len(nums):
            result.append(path[:])
            return
        path.append(nums[index])
        explore(index + 1)
        path.pop()
        explore(index + 1)

    explore(0)
    return result`,
    visual: { engine: "recursion", primary: "path", ghostLabel: "Choose, recurse, then undo the choice" },
  },
  {
    id: "generate-parentheses",
    topicId: "recursion-backtracking",
    title: "Generate Parentheses",
    difficulty: "medium",
    tags: ["backtracking", "recursion", "strings"],
    prompt: [
      "Given <code>n</code> pairs of parentheses, generate every well-formed combination.",
      "Backtrack while tracking how many opening and closing brackets you have used. You may add an opening bracket until you reach n, and a closing bracket only while it would not outnumber the opens.",
    ],
    constraints: ["1 ≤ n ≤ 8"],
    functionName: "generate_parentheses",
    starter: makeStarter("generate_parentheses", ["n"], [
      "# Track opened and closed counts along the current string.",
      "# Add ')' only when closed < opened.",
    ]),
    tests: [
      { args: [1], expected: ["()"] },
      { args: [2], expected: ["(())", "()()"], note: "Order does not matter." },
      {
        args: [3],
        expected: ["((()))", "(()())", "(())()", "()(())", "()()()"],
        note: "Order does not matter.",
      },
    ],
    check: "unordered",
    hints: hints(
      "A prefix is only extendable if you have not closed more brackets than you opened.",
      "Use recursive backtracking with opened/closed counters. Add '(' while opened < n; add ')' while closed < opened. Snapshot the string at length 2n.",
      "def build(current, opened, closed):\n    if len(current) == 2*n: append; return\n    if opened < n: build(current + '(', opened+1, closed)\n    if closed < opened: build(current + ')', opened, closed+1)",
      "if closed < opened:\n    build(current + ')', opened, closed + 1)"
    ),
    solution: `def generate_parentheses(n):
    result = []

    def build(current, opened, closed):
        if len(current) == 2 * n:
            result.append(current)
            return
        if opened < n:
            build(current + '(', opened + 1, closed)
        if closed < opened:
            build(current + ')', opened, closed + 1)

    build('', 0, 0)
    return result`,
    visual: { engine: "recursion", primary: "result", ghostLabel: "Only close a bracket that has an unmatched opener" },
  },
];

export const part3Meta = part3.map((problem) => ({
  id: problem.id,
  topicId: problem.topicId,
  examples: examplesFrom(problem.tests),
}));
