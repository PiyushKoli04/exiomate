import { PYTHON_LESSONS } from "./syllabus/python.js";

const flow = (steps, active = 0, vars = []) => ({ type: "flow", steps, active, vars });
const array = (values, active = [], pointers = {}) => ({ type: "array", values, active, pointers });
const bars = (values, active = [], sorted = []) => ({ type: "bars", values, active, sorted });
const chain = (values, active = []) => ({ type: "chain", values, active });
const stack = (values, active = []) => ({ type: "stack", values, active });
const queue = (values, active = []) => ({ type: "queue", values, active });
const tree = (values, active = [], visited = []) => ({ type: "tree", values, active, visited });
const graph = (nodes, edges, active = [], visited = []) => ({ type: "graph", nodes, edges, active, visited });
const grid = (rows, active = []) => ({ type: "grid", rows, active });
const bits = (value, active = []) => ({ type: "bits", value, active });
const buckets = (items, active = -1) => ({ type: "hash", items, active });
const metrics = (items) => ({ type: "metrics", items });

export const LESSONS = {
  foundations: {
    title: "How code actually runs",
    scenes: [
      {
        heading: "One small step at a time",
        caption:
          "A program never jumps. It evaluates one statement, changes a little state, then moves to the next line.",
        visual: flow(
          ["total = 0", "i = 1", "total = total + i", "i = 2", "return total"],
          0,
          [{ name: "total", value: "0" }]
        ),
      },
      {
        heading: "Loops are just repetition",
        caption:
          "A loop checks its condition, runs the body, updates its counter, and checks again. Nothing more magical than that.",
        visual: flow(
          ["for i in range(1, 4):", "    total = total + i", "i = 2", "total = 3", "loop ends"],
          1,
          [
            { name: "i", value: "2" },
            { name: "total", value: "3" },
          ]
        ),
      },
      {
        heading: "Every structure is a trade-off",
        caption:
          "Arrays read by index instantly but shift slowly. Hash maps look things up fast but spend memory. Pick the cost that matters.",
        visual: metrics([
          { label: "Array read", value: "O(1)", note: "instant access" },
          { label: "Array insert at front", value: "O(n)", note: "everything shifts" },
          { label: "Hash lookup", value: "O(1)", note: "uses more memory" },
        ]),
      },
      {
        heading: "Trace instead of guess",
        caption:
          "When code surprises you, follow its state line by line. DSA becomes obvious once you can see each step.",
        visual: flow(
          ["setup", "loop", "update", "return"],
          2,
          [{ name: "phase", value: "update" }]
        ),
      },
    ],
    checks: [
      {
        question: "What does a loop actually repeat?",
        options: [
          "The whole program from the top",
          "A condition check, the body, and a state update",
          "Only the final return statement",
        ],
        answer: 1,
        why: "Each pass re-checks the condition, runs the body, then updates something so the loop can eventually stop.",
      },
      {
        question: "Which operation becomes slower as an array grows?",
        options: ["Reading a[i]", "Inserting at the front", "Checking its length"],
        answer: 1,
        why: "Inserting at the front shifts every later element, so the work grows with the array size.",
      },
    ],
  },

  complexity: {
    title: "Big-O without the fog",
    scenes: [
      {
        heading: "Count the work, not the seconds",
        caption:
          "Big-O describes how effort grows with input size. Constants change the stopwatch; growth changes what is possible.",
        visual: metrics([
          { label: "One scan", value: "O(n)", note: "touch each item once" },
          { label: "Nested scan", value: "O(n^2)", note: "pairs of items" },
          { label: "Halve each step", value: "O(log n)", note: "binary search" },
        ]),
      },
      {
        heading: "Nested loops multiply",
        caption:
          "A loop inside a loop repeats its inner work for every outer step. Five outer steps times five inner steps means twenty-five visits.",
        visual: bars([5, 10, 15, 20, 25], [2], []),
      },
      {
        heading: "Halving is logarithmic",
        caption:
          "When each step throws away half the remaining input, the count shrinks fast: sixty-four, thirty-two, sixteen, eight, four, two, one.",
        visual: bars([64, 32, 16, 8, 4, 2, 1], [2], []),
      },
      {
        heading: "Space is a cost too",
        caption:
          "A new array or dictionary takes memory. In-place work uses constant extra space. Good solutions watch both dimensions.",
        visual: metrics([
          { label: "Auxiliary array", value: "O(n)", note: "one slot per item" },
          { label: "Hash map", value: "O(n)", note: "speed bought with memory" },
          { label: "In place", value: "O(1)", note: "constant extra space" },
        ]),
      },
    ],
    checks: [
      {
        question: "A loop runs n times inside another loop that runs n times. What is the cost?",
        options: ["O(n)", "O(n log n)", "O(n^2)"],
        answer: 2,
        why: "Nested loops multiply their bounds: n times n is quadratic work.",
      },
      {
        question: "Which pattern usually signals O(log n)?",
        options: ["Visiting every element once", "Halving the remaining range each step", "Sorting before scanning"],
        answer: 1,
        why: "Repeated halving reaches the answer in roughly log base two of n steps.",
      },
    ],
  },

  "arrays-strings": {
    title: "Arrays, strings, and two pointers",
    scenes: [
      {
        heading: "Indexing is instant",
        caption:
          "Array cells sit back-to-back, so reading a[3] costs the same as a[0]. Inserting near the front is what forces everything to shift.",
        visual: array(["A", "B", "C", "D", "E"], [3], {}),
      },
      {
        heading: "Two pointers close the gap",
        caption:
          "Place one index at each end and move them inward. Each pass resolves a pair without checking every possible combination.",
        visual: array([8, 3, 5, 1, 9, 2], [0, 5], { left: 0, right: 5 }),
      },
      {
        heading: "Prefix sums answer ranges",
        caption:
          "A prefix sum stores the running total. Any range sum becomes one subtraction instead of another loop.",
        visual: array([3, 4, 8, 9, 14, 23], [5], { total: 5 }),
      },
      {
        heading: "Strings are arrays with intent",
        caption:
          "Most string work is character comparison. Grow results with a list or builder instead of copying an immutable string each time.",
        visual: chain(["h", "e", "l", "l", "o"], [0, 4]),
      },
    ],
    checks: [
      {
        question: "Why is reading a[i] O(1)?",
        options: [
          "The array keeps a sorted index",
          "Elements are stored contiguously, so the address is calculated directly",
          "The value is cached from the last read",
        ],
        answer: 1,
        why: "Contiguous storage lets the computer compute the exact address of index i immediately.",
      },
      {
        question: "What does a two-pointer scan usually replace?",
        options: ["A single O(n) pass", "An O(n^2) pair check", "A sort"],
        answer: 1,
        why: "Two moving indices resolve pairs in one pass instead of testing every pair with nested loops.",
      },
    ],
  },

  "linked-lists": {
    title: "Linked lists, one link at a time",
    scenes: [
      {
        heading: "Nodes hold values and references",
        caption:
          "Each node stores its value and where the next node lives. You cannot jump to position k; you walk the links one by one.",
        visual: chain([4, 7, 12, 9, 15], [0]),
      },
      {
        heading: "Traversal follows the chain",
        caption:
          "Start at the head and keep moving to next until the pointer is empty. Every node is visited exactly once.",
        visual: chain([4, 7, 12, 9, 15], [2]),
      },
      {
        heading: "Rewire in a safe order",
        caption:
          "To reverse a list, save the next node first, then point the current node backward. Lose the next pointer and the rest disappears.",
        visual: chain([15, 9, 12, 7, 4], [1]),
      },
      {
        heading: "A dummy head removes edge cases",
        caption:
          "Place a sentinel node before the real head. Inserting at the front becomes the same operation as inserting anywhere else.",
        visual: chain(["dummy", 4, 7, 12], [0]),
      },
    ],
    checks: [
      {
        question: "What does reaching the kth node cost in a linked list?",
        options: ["O(1)", "O(k)", "O(log n)"],
        answer: 1,
        why: "There is no index math. You must follow k links from the head to get there.",
      },
      {
        question: "When reversing a linked list, what must you save before changing a link?",
        options: ["The previous value", "The next node", "The list length"],
        answer: 1,
        why: "Overwriting next before saving it disconnects the rest of the list.",
      },
    ],
  },

  "stacks-queues": {
    title: "Stacks, queues, and order",
    scenes: [
      {
        heading: "A stack is last-in, first-out",
        caption:
          "Push adds to the top and pop removes the top. That is exactly how nested brackets, undo history, and function calls behave.",
        visual: stack([2, 1, 2, 4, 3], [4]),
      },
      {
        heading: "A queue is first-in, first-out",
        caption:
          "Enqueue at the back, dequeue from the front. Fair order makes queues the engine behind buffering and breadth-first search.",
        visual: queue([3, 6, 9, 12], [0]),
      },
      {
        heading: "Monotonic stacks keep useful order",
        caption:
          "Before pushing a value, pop everything that loses to it. Each index is pushed and popped at most once, so the pass stays linear.",
        visual: stack([1, 2, 4], [2]),
      },
      {
        heading: "Choose the order you need",
        caption:
          "Nesting and depth-first work want a stack. Fair scheduling and breadth-first work want a queue. The order is the algorithm.",
        visual: metrics([
          { label: "Stack", value: "LIFO", note: "nesting, DFS, undo" },
          { label: "Queue", value: "FIFO", note: "BFS, buffering" },
          { label: "Both", value: "O(1)", note: "push, pop, enqueue, dequeue" },
        ]),
      },
    ],
    checks: [
      {
        question: "Which structure removes the most recently added item first?",
        options: ["Queue", "Stack", "Heap"],
        answer: 1,
        why: "A stack is last-in, first-out, so the newest item leaves first.",
      },
      {
        question: "Breadth-first search relies on which order?",
        options: ["Last-in, first-out", "First-in, first-out", "Sorted by value"],
        answer: 1,
        why: "BFS explores in waves, so it dequeues nodes in the order they were discovered.",
      },
    ],
  },

  searching: {
    title: "Searching by elimination",
    scenes: [
      {
        heading: "Linear search checks everything",
        caption:
          "With unsorted data there is no shortcut. Inspect each value until you find the target, costing one step per element.",
        visual: array([1, 3, 5, 7, 9, 11, 13, 15], [3], { current: 3 }),
      },
      {
        heading: "Binary search trusts order",
        caption:
          "Test the middle. If it is too small, the answer can only be to the right. If it is too large, only to the left.",
        visual: array([1, 3, 5, 7, 9, 11, 13, 15], [3], { low: 0, mid: 3, high: 7 }),
      },
      {
        heading: "Each step removes half",
        caption:
          "The remaining range keeps halving. Eight candidates become four, then two, then one, which is why the search is logarithmic.",
        visual: bars([8, 4, 2, 1], [1], []),
      },
      {
        heading: "Boundaries are the real test",
        caption:
          "Decide once whether your range includes the ends. Keep that rule consistent and off-by-one bugs disappear.",
        visual: array([1, 3, 5, 7, 9], [0, 4], { low: 0, high: 4 }),
      },
    ],
    checks: [
      {
        question: "What must be true for binary search to work?",
        options: ["The values are unique", "The data is sorted or follows a monotone rule", "The length is even"],
        answer: 1,
        why: "Binary search decides which half to discard, which only works when order is reliable.",
      },
      {
        question: "How many candidates remain after three halvings of a list of sixteen?",
        options: ["Eight", "Four", "Two"],
        answer: 2,
        why: "Sixteen becomes eight, then four, then two after three halvings.",
      },
    ],
  },

  sorting: {
    title: "Sorting, built from comparisons",
    scenes: [
      {
        heading: "Order starts as chaos",
        caption:
          "Sorting arranges values by repeatedly comparing them. The strategy decides whether the work grows quadratically or logarithmically.",
        visual: bars([7, 2, 9, 4, 1, 8, 3], [0, 1], []),
      },
      {
        heading: "Adjacent swaps are intuitive",
        caption:
          "Bubble sort compares neighbours and swaps when they are out of order. The largest values drift to the end, pass by pass.",
        visual: bars([2, 7, 9, 4, 1, 8, 3], [1, 2], [0, 1]),
      },
      {
        heading: "Divide and merge changes the curve",
        caption:
          "Merge sort splits the list in half, sorts each half, then merges two sorted runs in linear time. That gives n log n.",
        visual: bars([1, 2, 4, 7, 3, 8, 9], [3, 4], [0, 1, 2, 3]),
      },
      {
        heading: "Stability preserves ties",
        caption:
          "A stable sort keeps equal items in their original order. That matters when records are sorted by more than one field.",
        visual: metrics([
          { label: "Bubble", value: "O(n^2)", note: "simple, slow" },
          { label: "Merge", value: "O(n log n)", note: "stable, extra memory" },
          { label: "Comparison lower bound", value: "Omega(n log n)", note: "general case" },
        ]),
      },
    ],
    checks: [
      {
        question: "What is bubble sort's worst-case time?",
        options: ["O(n)", "O(n log n)", "O(n^2)"],
        answer: 2,
        why: "The nested passes compare and possibly swap across the remaining list many times.",
      },
      {
        question: "Why is merge sort O(n log n)?",
        options: [
          "It halves the list log n times and merges each level in O(n)",
          "It compares every pair exactly once",
          "It uses a hash map",
        ],
        answer: 0,
        why: "There are log n split levels, and each level merges a total of n items.",
      },
    ],
  },

  hashing: {
    title: "Hashing: remember what you saw",
    scenes: [
      {
        heading: "Keys map to buckets",
        caption:
          "A hash function turns a key into a bucket index. On average, inserting and looking up stays constant no matter how much is stored.",
        visual: buckets([["ada", "grace"], ["alan"], ["linus", "margaret"]], 1),
      },
      {
        heading: "Store the complement",
        caption:
          "For a pair summing to a target, remember what you would need. When that value appears, the pair is solved in one pass.",
        visual: buckets([["2 -> 0"], ["7 -> 1"], ["11 -> 2"]], 2),
      },
      {
        heading: "Collisions share a bucket",
        caption:
          "Two keys can land in the same bucket. The map keeps both and compares keys. Worst case degrades, but the average stays fast.",
        visual: buckets([["a", "k"], ["b"], ["c", "q", "z"]], 0),
      },
      {
        heading: "Sets are maps without values",
        caption:
          "A set stores unique keys only. Use it for membership tests and removing duplicates without writing a nested scan.",
        visual: metrics([
          { label: "Insert", value: "O(1)", note: "average" },
          { label: "Lookup", value: "O(1)", note: "average" },
          { label: "Memory", value: "O(n)", note: "the trade-off" },
        ]),
      },
    ],
    checks: [
      {
        question: "What is the average lookup cost of a hash map?",
        options: ["O(1)", "O(log n)", "O(n)"],
        answer: 0,
        why: "The hash jumps almost directly to a bucket; only collisions add extra comparisons.",
      },
      {
        question: "In the two-sum complement trick, what do you store?",
        options: [
          "The largest value seen so far",
          "Each value with its index so its complement can be found later",
          "The sorted version of the array",
        ],
        answer: 1,
        why: "Remembering seen values turns the partner search into a constant-time lookup.",
      },
    ],
  },

  trees: {
    title: "Trees: recursion made visible",
    scenes: [
      {
        heading: "Every subtree is a tree",
        caption:
          "A binary tree node has at most two children. Solve the left subtree, solve the right, then combine. The empty child is the base case.",
        visual: tree([4, 2, 7, 1, 3, 6, 9], [0], []),
      },
      {
        heading: "Traversal order is a choice",
        caption:
          "Preorder visits the node first, inorder visits between children, and postorder visits after both. Inorder on a search tree gives sorted values.",
        visual: tree([4, 2, 7, 1, 3, 6, 9], [1], [1, 0]),
      },
      {
        heading: "Recursion uses the call stack",
        caption:
          "Each pending call waits with its own local state. Depth-first traversal follows one branch all the way down before backing up.",
        visual: stack(["height(4)", "height(2)", "height(1)"], [2]),
      },
      {
        heading: "Breadth-first uses a queue",
        caption:
          "Level-order traversal visits every node at depth d before depth d plus one. A queue makes that wave ordering automatic.",
        visual: queue([4, 2, 7, 1], [0]),
      },
    ],
    checks: [
      {
        question: "What does an inorder traversal of a binary search tree produce?",
        options: ["Random order", "Sorted order", "Level order"],
        answer: 1,
        why: "Inorder visits all smaller values, then the node, then all larger values, so the output is sorted.",
      },
      {
        question: "Which structure does breadth-first traversal use?",
        options: ["A stack", "A queue", "A hash map"],
        answer: 1,
        why: "First-in, first-out order explores the tree one level at a time.",
      },
    ],
  },

  heaps: {
    title: "Heaps keep one promise",
    scenes: [
      {
        heading: "The smallest value stays on top",
        caption:
          "A heap is a complete tree with a simple rule: every parent beats its children. Only the root is guaranteed to be the global min or max.",
        visual: tree([1, 2, 4, 8, 9, 5], [0], []),
      },
      {
        heading: "The tree lives in an array",
        caption:
          "For index i, children are 2i plus one and 2i plus two. The parent is i minus one over two. No pointers are needed.",
        visual: array([1, 2, 4, 8, 9, 5], [0, 3, 4], { parent: 0 }),
      },
      {
        heading: "Push and pop repair order",
        caption:
          "Push bubbles a value upward. Pop moves the last value to the root and sifts it down. Both fixes travel one root-to-leaf path.",
        visual: bars([1, 2, 4, 8, 9, 5, 3], [6], [0]),
      },
      {
        heading: "Top-k without sorting everything",
        caption:
          "Keep a min-heap of size k. Each new value either loses to the root or replaces it, costing n log k instead of a full sort.",
        visual: metrics([
          { label: "Peek", value: "O(1)", note: "root only" },
          { label: "Push or pop", value: "O(log n)", note: "one path" },
          { label: "Streaming top-k", value: "O(n log k)", note: "size-k heap" },
        ]),
      },
    ],
    checks: [
      {
        question: "What does a heap guarantee?",
        options: ["The whole array is sorted", "Each parent beats its children", "Siblings are ordered"],
        answer: 1,
        why: "Heap order is local between parent and children. It does not fully sort the structure.",
      },
      {
        question: "What do push and pop cost in a heap?",
        options: ["O(1)", "O(log n)", "O(n)"],
        answer: 1,
        why: "The repair only travels the height of the tree, which is logarithmic.",
      },
    ],
  },

  graphs: {
    title: "Graphs: explore without loops",
    scenes: [
      {
        heading: "Anything can connect to anything",
        caption:
          "Graphs generalize trees. Nodes have edges to neighbours, and a node may be reached by many routes, including cycles.",
        visual: graph([0, 1, 2, 3, 4], [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 4]], [0], [0]),
      },
      {
        heading: "BFS explores in waves",
        caption:
          "Start at a source, enqueue its neighbours, and mark them visited. Every node at distance d is reached before distance d plus one.",
        visual: graph([0, 1, 2, 3, 4], [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 4]], [1, 2], [0, 1, 2]),
      },
      {
        heading: "Mark visited early",
        caption:
          "The classic graph bug is enqueueing a node twice. Mark it visited when it is added, not when it is removed.",
        visual: queue([0, 1, 2, 3], [0]),
      },
      {
        heading: "Representation shapes the work",
        caption:
          "An adjacency list uses memory proportional to edges. An adjacency matrix checks a pair instantly but pays quadratic space.",
        visual: metrics([
          { label: "Adjacency list", value: "O(V + E)", note: "good for sparse graphs" },
          { label: "Adjacency matrix", value: "O(V^2)", note: "fast pair checks" },
          { label: "BFS or DFS", value: "O(V + E)", note: "with a list" },
        ]),
      },
    ],
    checks: [
      {
        question: "Which traversal finds shortest paths in an unweighted graph?",
        options: ["Depth-first search", "Breadth-first search", "Binary search"],
        answer: 1,
        why: "BFS reaches nodes in distance order, so the first arrival is the shortest path.",
      },
      {
        question: "When should a node be marked visited?",
        options: ["When it is dequeued", "When it is enqueued", "After all neighbours are processed"],
        answer: 1,
        why: "Marking at enqueue time prevents the same node from entering the queue repeatedly.",
      },
    ],
  },

  "recursion-backtracking": {
    title: "Recursion and backtracking",
    scenes: [
      {
        heading: "Trust the smaller problem",
        caption:
          "A recursive function needs a base case and a step that moves toward it. Assume the smaller call already works, then combine its result.",
        visual: stack(["fib(4)", "fib(3)", "fib(2)"], [2]),
      },
      {
        heading: "The call stack holds state",
        caption:
          "Each paused call keeps its own locals and resumes where it stopped. Depth-first logic is just that stack doing its work.",
        visual: flow(
          ["if n <= 1: return n", "left = fib(n - 1)", "right = fib(n - 2)", "return left + right"],
          2,
          [{ name: "n", value: "4" }]
        ),
      },
      {
        heading: "Backtracking chooses and undoes",
        caption:
          "Add a choice, explore it, then remove it. That undo step lets one mutable path create every combination without copying branches.",
        visual: chain([1, 2, 3], [1]),
      },
      {
        heading: "Repeated work is a signal",
        caption:
          "Naive recursion recomputes the same subproblems. Memoization stores answers once, turning exponential branches into a table.",
        visual: tree([6, 4, 2, 3, 1, 2, 0], [2, 5], [0, 1, 2, 3]),
      },
    ],
    checks: [
      {
        question: "What two parts must every recursive function have?",
        options: ["A loop and an array", "A base case and a step toward it", "A hash map and a queue"],
        answer: 1,
        why: "Without a base case it never stops. Without progress it never reaches the base case.",
      },
      {
        question: "What is the order of backtracking?",
        options: ["Choose, explore, un-choose", "Sort, scan, return", "Push, pop, push"],
        answer: 0,
        why: "You commit to a choice, recurse, then undo so the next choice starts from a clean path.",
      },
    ],
  },

  greedy: {
    title: "Greedy choices, global proof",
    scenes: [
      {
        heading: "Commit to the local best",
        caption:
          "A greedy algorithm never reconsiders. That makes it fast, but only correct when a local best choice can never ruin the global answer.",
        visual: array([2, 3, 1, 1, 4], [0], { reach: 0 }),
      },
      {
        heading: "Track the reachable window",
        caption:
          "Jump Game keeps the furthest index reachable so far. If the scan ever passes that boundary, the end is impossible.",
        visual: flow(
          ["reach = 0", "i = 0: reach = 2", "i = 1: reach = 4", "i = 2: reach = 4", "reach >= last"],
          2,
          [
            { name: "i", value: "1" },
            { name: "reach", value: "4" },
          ]
        ),
      },
      {
        heading: "Running bests for prices",
        caption:
          "Best Time to Buy and Sell tracks the minimum price seen and the best profit so far. One pass captures the best pair.",
        visual: array([7, 1, 5, 3, 6, 4], [4], { min: 1, profit: 5 }),
      },
      {
        heading: "Know when greedy fails",
        caption:
          "With coins of one, three, and four, taking four first can leave a worse answer than three plus three. When local choices can strand you, use DP.",
        visual: metrics([
          { label: "Greedy", value: "4 + 1 + 1", note: "3 coins" },
          { label: "Optimal", value: "3 + 3", note: "2 coins" },
          { label: "Need proof", value: "Exchange", note: "or switch to DP" },
        ]),
      },
    ],
    checks: [
      {
        question: "What makes a greedy algorithm valid?",
        options: ["It always sorts first", "A local best choice can be shown safe globally", "It uses O(1) space"],
        answer: 1,
        why: "Greedy needs a proof that committing early never blocks an optimal solution.",
      },
      {
        question: "When is greedy the wrong tool?",
        options: [
          "When one local choice can force a worse global remainder",
          "When the input is an array",
          "When the answer is a number",
        ],
        answer: 0,
        why: "If a choice can strand you in a bad remainder, you likely need dynamic programming.",
      },
    ],
  },

  "dynamic-programming": {
    title: "Dynamic programming: solve once",
    scenes: [
      {
        heading: "Name the state first",
        caption:
          "DP starts with a precise subproblem. Coin change asks: what is the fewest coins for exactly this amount?",
        visual: grid(
          [
            [0, 1, 2, 3, 4],
            [0, 1, 2, 3, 4],
            [0, 1, 1, 2, 2],
          ],
          [2, 2]
        ),
      },
      {
        heading: "Write the recurrence",
        caption:
          "Each answer comes from smaller answers. Unique paths cells add the cell above and the cell to the left.",
        visual: grid(
          [
            [1, 1, 1, 1],
            [1, 2, 3, 4],
            [1, 3, 6, 10],
          ],
          [2, 2]
        ),
      },
      {
        heading: "Fill dependencies first",
        caption:
          "Base cases start the table. Every later cell is computed only after the cells it depends on already exist.",
        visual: grid(
          [
            [0, 1, 1, 1],
            [0, 1, 2, 3],
            [0, 1, 3, 6],
          ],
          [2, 2]
        ),
      },
      {
        heading: "Correct first, then compress",
        caption:
          "Many grids only need the previous row. Get the recurrence right and verify it against examples before trading clarity for space.",
        visual: metrics([
          { label: "States", value: "O(mn)", note: "each computed once" },
          { label: "Per state", value: "O(1)", note: "a few neighbours" },
          { label: "Space after", value: "O(n)", note: "one row" },
        ]),
      },
    ],
    checks: [
      {
        question: "What is a DP state?",
        options: [
          "The minimum information needed for a subproblem",
          "The final output only",
          "A random sample of the input",
        ],
        answer: 0,
        why: "The state names exactly which subproblem an entry solves so dependencies can be written down.",
      },
      {
        question: "How many times should each DP subproblem be computed?",
        options: ["Once", "Every time it is needed", "Twice for safety"],
        answer: 0,
        why: "Storing the answer once is the entire point; repeat computation is what memoization removes.",
      },
    ],
  },

  "bit-manipulation": {
    title: "Thinking in bits",
    scenes: [
      {
        heading: "Integers are arrays of bits",
        caption:
          "Thirteen is one one zero one in binary. Bit operations act on all of those yes-or-no values at once.",
        visual: bits("1101", [3, 2]),
      },
      {
        heading: "AND, OR, XOR, shifts",
        caption:
          "AND extracts bits, OR sets them, XOR flips them. Shifting left multiplies by powers of two; shifting right divides.",
        visual: bits("101101", [1, 4]),
      },
      {
        heading: "XOR cancels duplicates",
        caption:
          "Anything XOR itself is zero. XOR every value in a list of pairs and the one unpaired value survives, using constant space.",
        visual: bits("0100", [2]),
      },
      {
        heading: "The lowest set bit",
        caption:
          "The expression x AND negative x isolates the lowest one bit. The expression x AND x minus one removes it, counting ones quickly.",
        visual: metrics([
          { label: "Test bit k", value: "x & (1 << k)", note: "mask" },
          { label: "Clear lowest", value: "x & (x - 1)", note: "count ones" },
          { label: "Isolate lowest", value: "x & -x", note: "Fenwick trick" },
        ]),
      },
    ],
    checks: [
      {
        question: "Why does XOR find the unique value among pairs?",
        options: [
          "Pairs cancel to zero, leaving the unique value",
          "XOR sorts the values",
          "XOR stores values in a hash map",
        ],
        answer: 0,
        why: "Every duplicate contributes zero, so the accumulator ends as the only value that appeared once.",
      },
      {
        question: "What does x & (x - 1) do?",
        options: ["Sets the lowest bit", "Clears the lowest set bit", "Reverses all bits"],
        answer: 1,
        why: "Subtracting one flips the lowest one and everything below it; AND keeps the higher bits unchanged.",
      },
    ],
  },

  "advanced-structures": {
    title: "Specialist structures, specialist jobs",
    scenes: [
      {
        heading: "Union-Find tracks components",
        caption:
          "Each element points to a parent. Roots represent groups, and find walks to the root to answer connectivity questions.",
        visual: array([0, 1, 2, 3, 4, 5, 6, 7], [1, 3], { parent: 1 }),
      },
      {
        heading: "Union merges two groups",
        caption:
          "Union links two roots. Path compression flattens the walk, so repeated operations cost almost constant time.",
        visual: chain([0, 1, 3, 2, 4, 5], [1, 2]),
      },
      {
        heading: "Tries share prefixes",
        caption:
          "Every node is a prefix and every edge is a character. Looking up a word costs its length, no matter how many words are stored.",
        visual: tree([0, 1, 2, 3, 4, 5], [2, 3], [0, 1, 2, 3]),
      },
      {
        heading: "Pick the structure from the query",
        caption:
          "Dynamic connectivity wants Union-Find. Prefix search wants a trie. Range sums want a Fenwick or segment tree. The query tells you the tool.",
        visual: metrics([
          { label: "Union-Find", value: "near O(1)", note: "connectivity" },
          { label: "Trie", value: "O(L)", note: "prefix lookup" },
          { label: "Fenwick tree", value: "O(log n)", note: "range sums" },
        ]),
      },
    ],
    checks: [
      {
        question: "What does Union-Find maintain?",
        options: ["A sorted list", "Connected components under merges", "A hash table of keys"],
        answer: 1,
        why: "Union merges components incrementally and find answers whether two elements are in the same one.",
      },
      {
        question: "How long does a trie lookup take for a word of length L?",
        options: ["O(1)", "O(L)", "O(number of stored words)"],
        answer: 1,
        why: "You walk one edge per character, so the cost depends on the word length, not the dictionary size.",
      },
    ],
  },

  "python-basics": {
    title: "Variables & Cartons",
    scenes: [
      {
        heading: "A variable is just a cardboard carton",
        caption:
          "Suppose you are keeping score in a game. Take an empty cardboard carton and slap a sticker called score on the front. Drop ten points inside — now when you win five more, you take ten out and drop fifteen into the exact same carton.",
        visual: {
          type: "story-carton",
          varName: "score",
          firstValue: "10",
          deltaLabel: "+ 5",
          secondValue: "15",
          code: "score = score + 5",
        },
      },
      {
        heading: "Combine cartons with simple math",
        caption:
          "Put an input value straight into a calculation box like points times two. Storing the result in a clearly named carton keeps your math easy to read and reuse.",
        visual: {
          type: "story-machine",
          fnName: "double",
          inputVal: "10",
          ruleText: "× 2",
          outputVal: "20",
          code: "doubled = points * 2",
        },
      },
      {
        heading: "Return hands back what you built",
        caption:
          "When your calculation sits cleanly inside a variable, return hands that finished box back out of the function.",
        visual: {
          type: "story-carton",
          varName: "total",
          firstValue: "60",
          deltaLabel: "+ 15",
          secondValue: "75",
          code: "return total",
        },
      },
    ],
    checks: [
      {
        question: "If a carton labelled score holds 10 and we swap it for score + 5, what is in the carton now?",
        options: ["10", "15", "Both 10 and 15"],
        answer: 1,
        why: "A carton holds one item at a time — putting 15 inside replaces the old 10.",
      },
      {
        question: "What does `return doubled` do at the end of a function?",
        options: [
          "Deletes the doubled variable without returning anything",
          "Hands the value stored inside doubled back to the caller",
          "Runs the whole function twice",
        ],
        answer: 1,
        why: "Return sends the finished value out so tests and callers receive it.",
      },
    ],
  },

  "python-conditions": {
    title: "Conditions: Ticket Gates",
    scenes: [
      {
        heading: "Conditions work like a ticket gatekeeper",
        caption:
          "Think of a doorway at an event that checks your age or score. When the check is true, the green gate opens cleanly; otherwise execution takes the alternate path.",
        visual: {
          type: "story-gate",
          subject: "21",
          rule: "age >= 18?",
          yesLabel: "Allow",
          noLabel: "Wait",
          passes: true,
          code: 'if age >= 18: return "Allow"',
        },
      },
      {
        heading: "Put the strictest rule at the top gate",
        caption:
          "Suppose 15 matches both 3 and 5. Put the rarest rule first so Python checks divisibility by 15 before weaker checks ever run.",
        visual: {
          type: "story-gate",
          subject: "15",
          rule: "n % 15 == 0?",
          yesLabel: "FizzBuzz",
          noLabel: "Check 3 / 5",
          passes: true,
          code: "if n % 15 == 0: return 'FizzBuzz'",
        },
      },
      {
        heading: "When checks say no, fall back cleanly",
        caption:
          "If a value fails the check, Python skips the indented branch and follows the fallback path instead.",
        visual: {
          type: "story-gate",
          subject: "15",
          rule: "age >= 18?",
          yesLabel: "Allow",
          noLabel: "Wait",
          passes: false,
          code: 'else: return "Wait"',
        },
      },
    ],
    checks: [
      {
        question: "Why check n % 15 == 0 before n % 3 == 0 in FizzBuzz?",
        options: [
          "Because 15 is also divisible by 3, so putting 3 first would catch it early",
          "Because Python cannot check division by 3 without checking 15",
          "Because 3 is larger than 15",
        ],
        answer: 0,
        why: "The first matching return branch wins immediately, so the stricter combined case must come first.",
      },
      {
        question: "If age is 16 and the rule checks age >= 18, which path runs?",
        options: ["The Allow branch", "The Wait fallback branch", "Both branches together"],
        answer: 1,
        why: "Since 16 >= 18 is False, Python skips the if block and follows the fallback path.",
      },
    ],
  },

  "python-loops": {
    title: "Loops: Conveyor Belts",
    scenes: [
      {
        heading: "Start a tally basket at zero first",
        caption:
          "Before looping through any list, prepare an empty total carton at zero so every incoming number can add onto a clean start.",
        visual: {
          type: "story-carton",
          varName: "total",
          firstValue: "0",
          deltaLabel: "+ 2",
          secondValue: "2",
          code: "total = 0",
        },
      },
      {
        heading: "Walk down a conveyor belt item by item",
        caption:
          "A for loop pulls items off a belt one after another without you writing separate lines for each slot in the list.",
        visual: {
          type: "story-conveyor",
          items: [2, 4, 3],
          keepAll: true,
          rule: "every item",
          basketLabel: "total",
          code: "for x in nums: total += x",
        },
      },
      {
        heading: "Combine a loop with a sorting gate",
        caption:
          "Once a basic loop feels comfortable, place an if check inside the loop so only matching positive numbers drop into the basket.",
        visual: {
          type: "story-conveyor",
          items: [2, -1, 5, 3],
          rule: "> 0?",
          basketLabel: "total",
          code: "if value > 0: total += value",
        },
      },
    ],
    checks: [
      {
        question: "Why start the tally basket at 0 before the conveyor belt begins moving?",
        options: [
          "So the basket begins clean before adding incoming crates",
          "Because conveyor belts cannot carry negative numbers",
          "To make Python skip the first crate",
        ],
        answer: 0,
        why: "An empty tally basket starting at zero ensures the first crate adds cleanly onto 0.",
      },
      {
        question: "Where should `return total` sit in a summing loop?",
        options: [
          "Inside the loop after the first number",
          "After the loop finishes visiting every item",
          "Before initializing total = 0",
        ],
        answer: 1,
        why: "Returning inside the loop stops after one item; returning at the end delivers the full total.",
      },
    ],
  },

  "python-strings": {
    title: "Strings: Letter Tiles & Postboxes",
    scenes: [
      {
        heading: "Words sit in numbered letter slots",
        caption:
          "Think of a word like scrabble tiles lined up in numbered slots starting from zero. You can reach right into slot zero to grab the first letter, or count backwards from negative one.",
        visual: {
          type: "story-lockers",
          mode: "index",
          raw: "cat",
          code: "first = word[0]",
        },
      },
      {
        heading: "Sweep away messy spaces before matching",
        caption:
          "Users type extra spaces and random capitals all the time. Before comparing anything, brush off the outer spaces and smooth every letter down to lowercase.",
        visual: {
          type: "story-lockers",
          mode: "clean",
          raw: "  Ada  ",
          code: "clean = raw.strip().lower()",
        },
      },
      {
        heading: "Walk one finger from each end to test mirrors",
        caption:
          "Checking if a word reads the same backwards is like two fingers pointing at the first and last tile, marching inward until they meet in the middle.",
        visual: {
          type: "story-lockers",
          mode: "palindrome",
          raw: "racecar",
          code: "while left < right: left += 1; right -= 1",
        },
      },
    ],
    checks: [
      {
        question: 'If you sweep outer spaces off "  Hi  " and lowercase it, what remains?',
        options: ['"  hi  "', '"hi"', '"Hi"'],
        answer: 1,
        why: "strip() removes the outer spaces and lower() turns every letter lowercase.",
      },
      {
        question: "Why compare from both outer tiles inward?",
        options: [
          "Every outer pair must match cleanly without copying the whole string",
          "Strings cannot start at slot 0",
          "Lowercasing reverses letters automatically",
        ],
        answer: 0,
        why: "Matching front-to-back pairs confirms symmetry in place.",
      },
    ],
  },

  "python-lists-dicts": {
    title: "Train Cars vs Named Drawers",
    scenes: [
      {
        heading: "Lists are train cars hooked in order",
        caption:
          "A list keeps values linked in the exact order they arrived. Appending nine rolls one new train car onto the caboose without rearranging what came before.",
        visual: {
          type: "story-drawers",
          mode: "list",
          code: "items.append(9)",
        },
      },
      {
        heading: "Dictionaries are shop drawers with name tags",
        caption:
          "Whenever a ticket arrives, you do not search a whole shelf — you go straight to the drawer with that exact word on its label and bump its counter by one.",
        visual: {
          type: "story-drawers",
          mode: "dict",
          words: ["a", "b", "a"],
          code: "counts[word] = counts.get(word, 0) + 1",
        },
      },
    ],
    checks: [
      {
        question: 'If a drawer named "pear" does not exist yet, what does counts.get("pear", 0) give you?',
        options: ["A crash", "0", "It deletes the list"],
        answer: 1,
        why: "get(name, 0) hands back a clean zero fallback when the drawer isn't built yet.",
      },
      {
        question: "When keeping first-seen order without duplicates, what works best together?",
        options: [
          "Named drawers to remember seen items + train cars to keep order",
          "Sorting alphabetically every loop",
          "Replacing every item with zero",
        ],
        answer: 0,
        why: "The dictionary answers 'have I seen this?' instantly while the list preserves arrival order.",
      },
    ],
  },

  "python-functions": {
    title: "The Function Vending Machine",
    scenes: [
      {
        heading: "Drop ingredients in, get an answer back",
        caption:
          "Imagine a vending machine labelled add_tax. Drop twenty coins in the top chute, let the internal gears add five, and collect the packaged result twenty-five from the return tray.",
        visual: {
          type: "story-machine",
          fnName: "add_tax",
          inputVal: "20",
          ruleText: "+ 5",
          outputVal: "25",
          code: "def add_tax(price): return price + 5",
        },
      },
      {
        heading: "Checking conditions top-down like sorting gates",
        caption:
          "Inside a grading machine, score eighty-four misses the ninety gate, drops right through the eighty gate, and pops out card B without ever visiting lower rules.",
        visual: {
          type: "story-gate",
          subject: "84",
          rule: "score >= 80?",
          yesLabel: 'Grade "B"',
          noLabel: 'Lower grades',
          passes: true,
          code: 'if score >= 80: return "B"',
        },
      },
    ],
    checks: [
      {
        question: "Once a machine hits return and drops your snack, do the lines below still run for that press?",
        options: ["Yes, always", "No, return stops and hands back the result right away", "Only on numbers"],
        answer: 1,
        why: "return hands the packaged answer to whoever called the machine and finishes immediately.",
      },
      {
        question: "Why check score >= 90 before score >= 80?",
        options: [
          "Because 95 also passes >= 80, so checking 80 first would hand out B by mistake",
          "Because Python only accepts two rules",
          "To slow down the calculation",
        ],
        answer: 0,
        why: "Putting the strictest rule first makes sure high scores stop at the top gate.",
      },
    ],
  },

  "python-comprehensions": {
    title: "The Filter & Paint Factory",
    scenes: [
      {
        heading: "Filter odd items, transform matches into a fresh tray",
        caption:
          "Picture a compact factory tray: numbers march past an even-only sieve, matching items get squared like fresh paint, and land neatly in a brand new tray without touching the original pile.",
        visual: {
          type: "story-filter",
          mode: "comp",
          items: [1, 2, 3, 4],
          code: "[x * x for x in nums if x % 2 == 0]",
        },
      },
    ],
    checks: [
      {
        question: "Does a comprehension factory alter the original input list?",
        options: ["Yes", "No, it builds a brand new output list", "Only for even numbers"],
        answer: 1,
        why: "It always builds a brand new tray, leaving the original input untouched.",
      },
      {
        question: "What does [n + 1 for n in [10, 20]] build?",
        options: ["[11, 21]", "[10, 20]", "31"],
        answer: 0,
        why: "Each incoming value gets +1 painted on as it lands in the new tray.",
      },
    ],
  },

  "python-files-text": {
    title: "The Mailroom Slip Sorter",
    scenes: [
      {
        heading: "Sort incoming text slips line by line",
        caption:
          "Think of a mail clerk reading one paper slip at a time. Comment slips starting with # and damaged slips with no equals sign go straight to trash, while valid key=value slips tear neatly into drawers.",
        visual: {
          type: "story-filter",
          mode: "parse",
          code: 'key, sep, val = line.partition("=")',
        },
      },
    ],
    checks: [
      {
        question: 'What happens if you try partitioning a line with no "=" sign?',
        options: [
          "partition returns an empty separator safely so you can skip the slip",
          "Python deletes the entire dictionary",
          "It invents a random key",
        ],
        answer: 0,
        why: "Checking whether separator is empty makes broken lines trivial and crash-free to skip.",
      },
      {
        question: "Why check blank and # comment slips before splitting?",
        options: [
          "So non-data noise gets ignored before any parsing happens",
          "Because comments come at the bottom",
          "To make strings shorter",
        ],
        answer: 0,
        why: "Early skips keep the rest of the mail sorter clean and predictable.",
      },
    ],
  },

  "python-recursion": {
    title: "Opening Nested Parcels",
    scenes: [
      {
        heading: "Peel one digit, pass the smaller parcel inward",
        caption:
          "Imagine Russian nesting parcels labelled 123. Open the lid to keep 3, pass smaller parcel 12 inside, open it to keep 2, until solid core 1 cannot open further — then fold back up adding one plus two plus three.",
        visual: {
          type: "story-dolls",
          code: "return n % 10 + sum_digits(n // 10)",
        },
      },
    ],
    checks: [
      {
        question: "In our nested parcel analogy, what does the smallest single-digit box do?",
        options: [
          "It tries to open empty air forever",
          "It stops opening and returns its own digit as the base case",
          "It throws away previous digits",
        ],
        answer: 1,
        why: "The base case stops deeper calls and starts passing real answers back up.",
      },
      {
        question: "How do we shrink 123 down to 12 in Python?",
        options: ["123 // 10", "123 % 10", "123 + 10"],
        answer: 0,
        why: "Integer floor division // 10 chops off the last digit cleanly.",
      },
    ],
  },

  "python-mini-projects": {
    title: "Putting Everything Together",
    scenes: [
      {
        heading: "Pass student scores through the calculator, sort, then print",
        caption:
          "Each student name and score list drops into our calculator machine to get a numeric average. Sort all number cards highest-first before printing formatted report lines at the very end.",
        visual: {
          type: "story-machine",
          fnName: "build_report",
          inputVal: "Ada:90,94",
          ruleText: "avg & sort",
          outputVal: "Ada: 92.0",
          code: 'report.append(f"{name}: {average:.1f}")',
        },
      },
    ],
    checks: [
      {
        question: "Why calculate and sort numbers BEFORE formatting text strings?",
        options: [
          "So numerical sorting compares real values like 92.0 > 89.5 cleanly",
          "Because Python f-strings cannot display decimals",
          "To delete low scores",
        ],
        answer: 0,
        why: "Keep raw numbers for math and sorting, then turn them into pretty display strings once at the end.",
      },
    ],
  },
  ...PYTHON_LESSONS,
};

export function getLessonMedia(topicId) {
  return PYTHON_LESSONS[topicId] || LESSONS[topicId] || null;
}

export function lessonWatch(topicId) {
  const media = getLessonMedia(topicId);
  if (!media) return null;
  return {
    title: media.title,
    scenes: media.scenes.map((scene) => ({
      ...scene,
      narration: scene.narration || scene.caption,
      duration: scene.duration || estimateDuration(scene.caption),
    })),
  };
}

export function lessonChecks(topicId) {
  return getLessonMedia(topicId)?.checks || [];
}

function estimateDuration(text) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean).length;
  return Math.min(24, Math.max(9, Math.round(words / 2.35 + 3)));
}
