export const LEVELS = [
  { id: 1, name: "Foundations", color: "#E8591C", description: "How programs move through memory and time." },
  { id: 2, name: "Complexity", color: "#EF7B45", description: "Learn to measure what your code actually costs." },
  { id: 3, name: "Arrays & Strings", color: "#D9534F", description: "Contiguous memory, two pointers, and sliding windows." },
  { id: 4, name: "Linked Lists", color: "#C06C84", description: "Pointers, nodes, and non-contiguous thinking." },
  { id: 5, name: "Stacks & Queues", color: "#6C5B7B", description: "LIFO and FIFO — the workhorses of traversal." },
  { id: 6, name: "Searching", color: "#355C7D", description: "Find values faster by eliminating space." },
  { id: 7, name: "Sorting", color: "#2A9D8F", description: "Order out of chaos, one comparison at a time." },
  { id: 8, name: "Hashing", color: "#E9C46A", description: "Trade memory for constant-time lookups." },
  { id: 9, name: "Trees", color: "#57A773", description: "Hierarchies, traversals, and recursive structure." },
  { id: 10, name: "Heaps", color: "#8E7DBE", description: "Keep the most important item on top." },
  { id: 11, name: "Graphs", color: "#4E8FBF", description: "Model networks and explore connections." },
  { id: 12, name: "Recursion & Backtracking", color: "#B56576", description: "Solve big problems by trusting smaller ones." },
  { id: 13, name: "Greedy", color: "#E08D3C", description: "Make the locally best choice, prove it globally." },
  { id: 14, name: "Dynamic Programming", color: "#5C6BC0", description: "Remember subproblems, avoid recomputation." },
  { id: 15, name: "Bit Manipulation", color: "#C2185B", description: "Think in binary and unlock very fast tricks." },
  { id: 16, name: "Advanced Structures", color: "#3D405B", description: "Union-Find, tries, and specialist tooling." },
];

export const TOPICS = [
  {
    id: "foundations",
    level: 1,
    title: "Foundations & Big-O",
    tagline: "What actually happens when code runs?",
    engine: "flow",
    engineLabel: "Execution flow",
    minutes: 18,
    icon: "spark",
    summary:
      "Before choosing a data structure, understand the machine underneath: sequence, state, and repetition. In this first stop you will watch a simple program execute one step at a time.",
    explanation: [
      {
        title: "Every program is a sequence of small steps",
        body:
          "A processor does not 'run a loop' — it repeatedly evaluates a condition, executes a body, and updates variables. Visualizing those tiny steps makes performance intuitive instead of mysterious. Each assignment changes state; each branch chooses a future.",
      },
      {
        title: "Startup, loop, update, exit",
        body:
          "Most algorithmic code has four visible phases: prepare inputs, iterate over work, update accumulated state, and return a result. When you can name the phase you are in, you can predict where time is spent and how changes to input size will affect total work.",
      },
      {
        title: "Why DSA is really about trade-offs",
        body:
          "Arrays are fast to index but slow to insert. Hash maps make lookups instant but cost memory. Every structure in this roadmap is a deliberate trade-off. Keep asking: what operation happens most often, and which structure makes it cheapest?",
      },
    ],
    complexity: [
      { operation: "Read a variable", cost: "O(1)" },
      { operation: "Loop over n items", cost: "O(n)" },
      { operation: "Nested loop", cost: "O(n²)" },
    ],
    keyPoints: [
      "Programs execute one small step at a time — trace them, don't guess them.",
      "Name the phase: setup, loop, update, return.",
      "Performance is the number of meaningful operations as input grows.",
      "Most DSA decisions are memory-for-speed trades.",
    ],
    demos: [
      {
        id: "sum-loop",
        title: "Watch a loop accumulate",
        note: "Each event is a real interpreter step. Scrub the timeline and inspect how total changes.",
        code: `def sum_to_n(n):
    total = 0
    for i in range(1, n + 1):
        total = total + i
    return total

print(sum_to_n(9))`,
      },
    ],
    problems: ["sum-first-n", "count-evens"],
  },
  {
    id: "complexity",
    level: 2,
    title: "Complexity Analysis",
    tagline: "Predict cost before you ever press Run.",
    engine: "flow",
    engineLabel: "Operation counter",
    minutes: 22,
    icon: "chart",
    summary:
      "Big-O is a language for comparing growth. This topic turns hidden nested loops into a visible operation count so you can feel the difference between linear and quadratic work.",
    explanation: [
      {
        title: "Count operations, ignore constants",
        body:
          "Big-O describes how work grows with input size, not exact milliseconds. A loop that touches every item is O(n). A loop inside a loop is O(n²). Constants and lower-order terms matter for real speed, but not for how a solution scales.",
      },
      {
        title: "Loops compose multiplicatively",
        body:
          "Sequential loops add: O(n) + O(n) is still O(n). Nested loops multiply: n iterations inside n iterations is n². Halving your search space each step is O(log n) — the signature of binary search and balanced trees.",
      },
      {
        title: "Space is a cost too",
        body:
          "Every new array, map, or recursion frame consumes memory. An in-place algorithm uses O(1) auxiliary space; building a map of n items uses O(n). Interviewers care about both dimensions.",
      },
    ],
    complexity: [
      { operation: "Single scan", cost: "O(n)" },
      { operation: "Nested scan", cost: "O(n²)" },
      { operation: "Halve each step", cost: "O(log n)" },
    ],
    keyPoints: [
      "Drop constants and lower-order terms.",
      "Nested loops multiply their bounds.",
      "O(log n) usually means the problem halves each step.",
      "Auxiliary space counts too.",
    ],
    demos: [
      {
        id: "nested-ops",
        title: "Feel n² grow",
        note: "The operation counter tracks every update. Compare n=4 with n=8 by editing the sample input.",
        code: `def pair_count(n):
    operations = 0
    for i in range(n):
        for j in range(n):
            operations = operations + 1
    return operations

print(pair_count(7))`,
      },
      {
        id: "halving",
        title: "Feel log n shrink",
        note: "Each loop halves the remaining work. This is why logarithms show up everywhere.",
        code: `def halving_steps(n):
    steps = 0
    while n > 1:
        n = n // 2
        steps = steps + 1
    return steps

print(halving_steps(64))`,
      },
    ],
    problems: ["count-operations", "is-power-of-two"],
  },
  {
    id: "arrays-strings",
    level: 3,
    title: "Arrays & Strings",
    tagline: "Two pointers. One contiguous block of memory.",
    engine: "array",
    engineLabel: "Array visualizer",
    minutes: 35,
    icon: "array",
    summary:
      "Arrays are the substrate of almost every algorithm. Learn to move indices deliberately, use two pointers to avoid nested loops, and keep running totals with prefix sums.",
    explanation: [
      {
        title: "Random access is the superpower",
        body:
          "Because the elements sit back-to-back, reading a[i] takes the same time for every i. That O(1) indexing unlocks binary search, two pointers, and dynamic programming tables. The cost appears when you insert or delete near the front: everything shifts.",
      },
      {
        title: "Two pointers collapse nested scans",
        body:
          "If a problem asks about pairs or a sorted range, consider moving two indices toward each other. Instead of checking every pair in O(n²), each pointer only moves forward or inward — giving O(n) with clear invariants.",
      },
      {
        title: "Strings are arrays with intent",
        body:
          "Most string problems are array problems with character comparisons. Watch out for immutability in languages like Java and Python: building a result character by character can be O(n²) if handled carelessly. Use lists or builders when growing output.",
      },
    ],
    complexity: [
      { operation: "Index a[i]", cost: "O(1)" },
      { operation: "Scan", cost: "O(n)" },
      { operation: "Insert at front", cost: "O(n)" },
    ],
    keyPoints: [
      "Array indexing is O(1); shifting is O(n).",
      "Two pointers turn many pair problems into linear scans.",
      "Prefix sums answer range questions in O(1).",
      "Strings can be arrays, but immutability changes cost.",
    ],
    demos: [
      {
        id: "reverse-pointers",
        title: "Reverse with two pointers",
        note: "The tuple swap emits a real swap event. Watch left and right close the gap.",
        code: `def reverse(values):
    left, right = 0, len(values) - 1
    while left < right:
        values[left], values[right] = values[right], values[left]
        left += 1
        right -= 1
    return values

print(reverse([8, 3, 5, 1, 9, 2]))`,
      },
      {
        id: "prefix-sum",
        title: "Build a prefix sum",
        note: "Every new cell holds the sum so far. Range sums become a single subtraction.",
        code: `def prefix_sums(nums):
    result = [0] * len(nums)
    total = 0
    for i in range(len(nums)):
        total = total + nums[i]
        result[i] = total
    return result

print(prefix_sums([3, 1, 4, 1, 5, 9]))`,
      },
    ],
    problems: ["two-sum", "reverse-string", "max-subarray"],
  },
  {
    id: "linked-lists",
    level: 4,
    title: "Linked Lists",
    tagline: "Nodes that know only their neighbours.",
    engine: "linked-list",
    engineLabel: "Linked list visualizer",
    minutes: 28,
    icon: "link",
    summary:
      "A linked list gives up random access in exchange for cheap insertion and deletion. Learn node-by-node traversal, pointer rewiring, and why dummy heads make merges elegant.",
    explanation: [
      {
        title: "Nodes are values plus references",
        body:
          "Each node stores data and the address of the next node. You reach position k by walking k links, so access is O(n). But once you hold the previous node, inserting or deleting is a constant-time pointer change.",
      },
      {
        title: "Rewire pointers in the right order",
        body:
          "The classic reverse algorithm is all about order: save next, point current backwards, then advance current and previous. If you overwrite a pointer before saving its value, the rest of the list disappears. Visualize each assignment.",
      },
      {
        title: "Dummy heads remove edge cases",
        body:
          "A sentinel node before the real head makes insertion at the front identical to insertion anywhere else. At the end, return dummy.next. This one trick simplifies merging, deletion, and partition problems.",
      },
    ],
    complexity: [
      { operation: "Access node k", cost: "O(k)" },
      { operation: "Insert at head", cost: "O(1)" },
      { operation: "Traverse", cost: "O(n)" },
    ],
    keyPoints: [
      "Linked lists trade random access for cheap rewiring.",
      "Save the next pointer before changing links.",
      "A dummy head removes front-of-list edge cases.",
      "Two-pointer techniques work here too (slow/fast).",
    ],
    demos: [
      {
        id: "traverse",
        title: "Walk the chain",
        note: "The visualizer treats each value as a node. Follow the current pointer through the list.",
        code: `values = [4, 7, 12, 9, 15]
current = 0
order = []
while current < len(values):
    order.append(values[current])
    current = current + 1
print(order)`,
        initial: [4, 7, 12, 9, 15],
        primary: "values",
      },
      {
        id: "reverse-nodes",
        title: "Reverse the chain",
        note: "The same pointer dance used for reversing linked lists, shown over node values.",
        code: `values = [4, 7, 12, 9, 15]
left, right = 0, len(values) - 1
while left < right:
    values[left], values[right] = values[right], values[left]
    left += 1
    right -= 1
print(values)`,
        initial: [4, 7, 12, 9, 15],
        primary: "values",
      },
    ],
    problems: ["reverse-list", "merge-two-lists"],
  },
  {
    id: "stacks-queues",
    level: 5,
    title: "Stacks & Queues",
    tagline: "Order of service: last-in or first-in?",
    engine: "stack",
    engineLabel: "Stack visualizer",
    minutes: 32,
    icon: "layers",
    summary:
      "Stacks solve nesting and undo; queues solve fairness and breadth-first exploration. Master these two orders and a whole family of algorithms becomes obvious.",
    explanation: [
      {
        title: "A stack is a pile with one opening",
        body:
          "Push adds to the top, pop removes the top. The last item pushed is the first removed, which perfectly mirrors nested structures: brackets, function calls, undo history, and depth-first search.",
      },
      {
        title: "A queue is a line",
        body:
          "Enqueue joins the back, dequeue leaves the front. This first-in-first-out discipline is the engine behind BFS, task scheduling, and buffering. A double-ended queue (deque) supports both ends in O(1).",
      },
      {
        title: "Monotonic stacks keep useful order",
        body:
          "Sometimes you keep items in sorted order inside the stack. By popping everything smaller before pushing a new value, you can answer 'next greater element' questions in one pass — every index enters and leaves at most once.",
      },
    ],
    complexity: [
      { operation: "Push / pop", cost: "O(1)" },
      { operation: "Enqueue / dequeue", cost: "O(1)" },
      { operation: "Peek", cost: "O(1)" },
    ],
    keyPoints: [
      "Stacks are LIFO — nesting, undo, DFS.",
      "Queues are FIFO — buffering, scheduling, BFS.",
      "A monotonic stack can store indices, not just values.",
      "Each element is pushed and popped at most once.",
    ],
    demos: [
      {
        id: "next-greater",
        title: "Monotonic stack in action",
        note: "Smaller indices are popped until the stack is useful again. Watch resolved values appear in result.",
        engine: "stack",
        code: `def next_greater(nums):
    stack = []
    result = [0] * len(nums)
    for i in range(len(nums)):
        while stack and nums[stack[-1]] < nums[i]:
            idx = stack.pop()
            result[idx] = nums[i]
        stack.append(i)
    return result

print(next_greater([2, 1, 2, 4, 3]))`,
      },
      {
        id: "queue-basics",
        title: "Queue in action",
        note: "Items leave in the exact order they arrived. This is the BFS heartbeat.",
        engine: "queue",
        code: `from collections import deque

queue = deque()
for value in [3, 6, 9, 12]:
    queue.append(value)

order = []
while queue:
    order.append(queue.popleft())
print(order)`,
      },
    ],
    problems: ["valid-parentheses", "daily-temperatures"],
  },
  {
    id: "searching",
    level: 6,
    title: "Searching",
    tagline: "Throw away half the haystack.",
    engine: "array",
    engineLabel: "Search visualizer",
    minutes: 26,
    icon: "search",
    summary:
      "Linear search checks everything. Binary search assumes order and eliminates half the remaining range each step. Watch low and high converge on the answer.",
    explanation: [
      {
        title: "Linear search is the baseline",
        body:
          "Inspect each element until you find the target. It works on unsorted data and costs O(n). When the input is small or unordered, it is often the right answer.",
      },
      {
        title: "Binary search needs a monotone predicate",
        body:
          "If the data is sorted — or if a true/false condition flips exactly once across the input — you can test the middle and discard one side. Each step halves the search space, so the loop runs about log₂(n) times.",
      },
      {
        title: "Boundaries are where bugs live",
        body:
          "Decide once whether your range is inclusive or exclusive. Use mid = low + (high - low) // 2 to avoid overflow in fixed-width languages. For 'first position' variants, keep searching left even after a match.",
      },
    ],
    complexity: [
      { operation: "Linear search", cost: "O(n)" },
      { operation: "Binary search", cost: "O(log n)" },
      { operation: "Sort + binary search", cost: "O(n log n)" },
    ],
    keyPoints: [
      "Binary search requires sorted data or a monotone predicate.",
      "Halving the range gives O(log n).",
      "Keep range invariants explicit to avoid off-by-one bugs.",
      "For first/last occurrences, keep searching even after a hit.",
    ],
    demos: [
      {
        id: "binary-search",
        title: "Converge on a target",
        note: "Watch low, mid, and high. Each comparison removes roughly half the candidates.",
        code: `def binary_search(nums, target):
    low, high = 0, len(nums) - 1
    while low <= high:
        mid = low + (high - low) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1

print(binary_search([1, 3, 5, 7, 9, 11, 13, 15], 13))`,
      },
    ],
    problems: ["binary-search", "search-insert", "search-range"],
  },
  {
    id: "sorting",
    level: 7,
    title: "Sorting",
    tagline: "Build order from comparisons.",
    engine: "sorting",
    engineLabel: "Sorting visualizer",
    minutes: 34,
    icon: "bars",
    summary:
      "Sorting exposes the raw mechanics of comparisons, swaps, and divide-and-conquer. Start with adjacent swaps, then split the problem in half with merge sort.",
    explanation: [
      {
        title: "Quadratic sorts are easy to reason about",
        body:
          "Bubble sort repeatedly swaps out-of-order neighbours; selection sort grows a sorted prefix; insertion sort slides each new element into place. They are O(n²) in the worst case but often fine for tiny or nearly sorted inputs.",
      },
      {
        title: "Divide and conquer changes the curve",
        body:
          "Merge sort splits the array in half, sorts each half, then merges two sorted runs in linear time. The recurrence T(n)=2T(n/2)+O(n) gives O(n log n). The trade-off is extra memory for the merge buffer.",
      },
      {
        title: "Stability matters for records",
        body:
          "A stable sort preserves the relative order of equal keys. This is essential when sorting by multiple fields: sort by the secondary key first, then by the primary key. Python's sort and Java's object sort are stable; quicksort typically is not.",
      },
    ],
    complexity: [
      { operation: "Bubble / selection / insertion", cost: "O(n²)" },
      { operation: "Merge sort", cost: "O(n log n)" },
      { operation: "Python sorted()", cost: "O(n log n)" },
    ],
    keyPoints: [
      "Adjacent-swap sorts are O(n²) but intuitive.",
      "Merge sort splits, sorts, and merges in O(n log n).",
      "Comparison sorts cannot beat Ω(n log n) in the general case.",
      "Stability preserves the order of equal elements.",
    ],
    demos: [
      {
        id: "bubble",
        title: "Bubble sort",
        note: "Compare neighbours; swap when out of order. The largest value bubbles to the end each pass.",
        code: `def bubble_sort(values):
    n = len(values)
    for i in range(n):
        for j in range(0, n - i - 1):
            if values[j] > values[j + 1]:
                values[j], values[j + 1] = values[j + 1], values[j]
    return values

print(bubble_sort([7, 2, 9, 4, 1, 8, 3]))`,
      },
    ],
    problems: ["bubble-sort", "sort-colors"],
  },
  {
    id: "hashing",
    level: 8,
    title: "Hashing",
    tagline: "Remember what you have already seen.",
    engine: "hash",
    engineLabel: "Hash map visualizer",
    minutes: 30,
    icon: "hash",
    summary:
      "Hash maps turn values into bucket locations. In practice they give O(1) average lookup, which makes them the default tool for counting, deduplication, and complement lookups.",
    explanation: [
      {
        title: "A hash function maps keys to buckets",
        body:
          "The map applies a hash to a key, reduces it to an index, and stores the entry there. If two keys collide, the bucket keeps both and compares keys. On average, lookup stays constant; worst case degrades to O(n).",
      },
      {
        title: "The complement trick",
        body:
          "When you need a pair summing to a target, store what you would need instead of re-scanning: while visiting x, ask whether target − x has already been seen. This converts O(n²) pair checking into a single O(n) pass.",
      },
      {
        title: "Sets are maps without values",
        body:
          "A set stores unique keys only. Use it for deduplication and membership tests. For sequences, remember that hash containers do not preserve input order unless the language explicitly promises it.",
      },
    ],
    complexity: [
      { operation: "Insert", cost: "O(1) average" },
      { operation: "Lookup", cost: "O(1) average" },
      { operation: "Memory", cost: "O(n)" },
    ],
    keyPoints: [
      "Hash maps trade memory for fast lookup.",
      "Store the complement to replace nested loops.",
      "Collisions are handled by buckets; worst case is O(n).",
      "Sets are perfect for deduplication and membership.",
    ],
    demos: [
      {
        id: "two-sum-map",
        title: "Complement lookup",
        note: "Watch buckets fill. When the complement of the current value is present, the pair is solved.",
        code: `def two_sum(nums, target):
    seen = {}
    for i in range(len(nums)):
        needed = target - nums[i]
        if needed in seen:
            return [seen[needed], i]
        seen[nums[i]] = i
    return []

print(two_sum([2, 7, 11, 15], 26))`,
      },
    ],
    problems: ["contains-duplicate", "first-unique-char"],
  },
  {
    id: "trees",
    level: 9,
    title: "Trees",
    tagline: "Recursion made visible.",
    engine: "tree",
    engineLabel: "Tree visualizer",
    minutes: 36,
    icon: "tree",
    summary:
      "Trees model hierarchy: file systems, syntax, decision spaces. Their recursive structure makes traversal code tiny — and makes the call stack the real algorithm.",
    explanation: [
      {
        title: "Every subtree is a tree",
        body:
          "A binary tree node has at most two children. That self-similarity is why recursion fits: to solve the whole tree, solve the left subtree, solve the right subtree, then combine. Your base case is an empty child.",
      },
      {
        title: "Traversal order is a choice",
        body:
          "Preorder visits node before children; inorder visits between children; postorder visits after both. For a binary search tree, inorder produces sorted values. For depth calculations, postorder returns child answers before the parent needs them.",
      },
      {
        title: "Breadth-first needs a queue",
        body:
          "Level-order traversal visits all nodes at depth d before depth d+1. Keep a queue of nodes; pop a node, enqueue its children. This is the same BFS engine you will reuse on graphs.",
      },
    ],
    complexity: [
      { operation: "Traverse all nodes", cost: "O(n)" },
      { operation: "Depth / height", cost: "O(n)" },
      { operation: "Recursion space", cost: "O(h)" },
    ],
    keyPoints: [
      "A tree is recursively defined; write recursive solutions.",
      "Inorder on a BST gives sorted output.",
      "Depth-first uses the call stack; breadth-first uses a queue.",
      "Most tree algorithms touch each node exactly once.",
    ],
    demos: [
      {
        id: "tree-depth",
        title: "Postorder depth",
        note: "The tree is stored level-by-level. Watch visits light up as recursion returns heights upward.",
        code: `tree = [4, 2, 7, 1, 3, 6, 9]

def height(index):
    if index >= len(tree) or tree[index] is None:
        return 0
    left = height(index * 2 + 1)
    right = height(index * 2 + 2)
    return 1 + max(left, right)

print(height(0))`,
        primary: "tree",
        initialTree: [4, 2, 7, 1, 3, 6, 9],
      },
    ],
    problems: ["max-depth", "level-order"],
  },
  {
    id: "heaps",
    level: 10,
    title: "Heaps & Priority Queues",
    tagline: "The most important item, always on top.",
    engine: "tree",
    engineLabel: "Heap visualizer",
    minutes: 26,
    icon: "heap",
    summary:
      "A heap is a complete binary tree stored in an array. It does not fully sort — it simply guarantees the root is the min or max, which is exactly what schedulers and top-k problems need.",
    explanation: [
      {
        title: "Shape plus heap order",
        body:
          "A binary heap is a complete tree: every level is full except possibly the last, which fills left to right. The heap property says each parent beats its children. There is no ordering between siblings, so only the root is globally guaranteed.",
      },
      {
        title: "Array indexing is the tree",
        body:
          "Store the tree in a flat list. For index i, children live at 2i+1 and 2i+2, and the parent at (i−1)//2. Push bubbles up; pop moves the last element to the root and sifts down. Both cost O(log n).",
      },
      {
        title: "Top-k without full sorting",
        body:
          "To keep the k largest seen so far, maintain a min-heap of size k. Each new value either loses to the root or replaces it. The total cost is O(n log k), often far less than sorting everything.",
      },
    ],
    complexity: [
      { operation: "Peek min/max", cost: "O(1)" },
      { operation: "Push / pop", cost: "O(log n)" },
      { operation: "Build heap", cost: "O(n)" },
    ],
    keyPoints: [
      "A heap guarantees only the root, not full order.",
      "It lives in an array; child indices are 2i+1 and 2i+2.",
      "Push and pop cost O(log n).",
      "Size-k heap solves streaming top-k in O(n log k).",
    ],
    demos: [
      {
        id: "heap-sort",
        title: "Heap in, sorted out",
        note: "Values bubble up as they enter, then the minimum keeps surfacing. This is heap sort's core.",
        code: `import heapq

heap = []
for value in [5, 2, 8, 1, 9, 4]:
    heapq.heappush(heap, value)

order = []
while heap:
    order.append(heapq.heappop(heap))
print(order)`,
        primary: "heap",
      },
    ],
    problems: ["kth-largest", "last-stone-weight"],
  },
  {
    id: "graphs",
    level: 11,
    title: "Graphs",
    tagline: "Explore the network without getting lost.",
    engine: "graph",
    engineLabel: "Graph visualizer",
    minutes: 38,
    icon: "graph",
    summary:
      "Graphs generalize trees: anything can connect to anything. The two core lenses are breadth-first exploration with a queue and depth-first exploration with a stack or recursion.",
    explanation: [
      {
        title: "Representation shapes your solution",
        body:
          "An adjacency list (node → neighbours) is usually best for sparse graphs. An adjacency matrix offers O(1) edge checks but costs O(V²) memory. Choose based on whether you iterate edges or query pairs most.",
      },
      {
        title: "BFS explores in waves",
        body:
          "Start from a source, enqueue neighbours, and mark visited before enqueueing. BFS reaches every node at distance d before distance d+1, so it finds shortest paths in unweighted graphs.",
      },
      {
        title: "Mark visited early",
        body:
          "The most common graph bug is adding a node to the queue multiple times. Mark it visited at the moment it is enqueued, not when it is dequeued. A visited set is also how you avoid cycles and infinite loops.",
      },
    ],
    complexity: [
      { operation: "BFS / DFS", cost: "O(V + E)" },
      { operation: "Adjacency list space", cost: "O(V + E)" },
      { operation: "Adjacency matrix space", cost: "O(V²)" },
    ],
    keyPoints: [
      "Traversal is O(V + E) with an adjacency list.",
      "BFS finds shortest unweighted paths; DFS explores deep paths.",
      "Mark nodes visited at enqueue (BFS) to avoid duplicates.",
      "Graphs teach the stack/queue patterns in their natural habitat.",
    ],
    demos: [
      {
        id: "bfs",
        title: "Breadth-first traversal",
        note: "The queue drives the wave. Nodes light up as they leave the queue.",
        code: `from collections import deque

graph = {0: [1, 2], 1: [0, 3], 2: [0, 3, 4], 3: [1, 2, 4], 4: [2, 3]}
queue = deque([0])
visited = set()
visited.add(0)
order = []

while queue:
    node = queue.popleft()
    order.append(node)
    for neighbor in graph[node]:
        if neighbor not in visited:
            visited.add(neighbor)
            queue.append(neighbor)

print(order)`,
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
      },
    ],
    problems: ["bfs-order", "dfs-order"],
  },
  {
    id: "recursion-backtracking",
    level: 12,
    title: "Recursion & Backtracking",
    tagline: "Trust the smaller version of the problem.",
    engine: "recursion",
    engineLabel: "Call stack visualizer",
    minutes: 40,
    icon: "stack",
    summary:
      "Recursion solves a problem by delegating smaller copies of itself. Backtracking adds choice, undo, and search — perfect for subsets, permutations, and constraint puzzles.",
    explanation: [
      {
        title: "Base case first, then trust",
        body:
          "Every recursive function needs a stopping condition and a step that moves toward it. Assume the recursive call already works on the smaller input, and focus on combining its result with the current level.",
      },
      {
        title: "The call stack is state",
        body:
          "Each pending call keeps its own locals and resumes exactly where it paused. Visualizing those frames explains both the elegance and the O(depth) memory cost. Deep recursion can overflow the stack in real runtimes.",
      },
      {
        title: "Backtracking is choose, explore, un-choose",
        body:
          "At each decision point, add a choice to the current path, recurse, then remove it. That undo step is what lets one mutable path array produce all combinations without duplicating memory for every branch.",
      },
    ],
    complexity: [
      { operation: "Fibonacci (naive)", cost: "O(2ⁿ)" },
      { operation: "Subsets", cost: "O(n · 2ⁿ)" },
      { operation: "Call stack space", cost: "O(depth)" },
    ],
    keyPoints: [
      "Define a base case before writing the recursive step.",
      "The call stack grows with recursion depth.",
      "Backtracking is choose → explore → un-choose.",
      "Memoization turns overlapping recursion into DP.",
    ],
    demos: [
      {
        id: "fib",
        title: "See the call tree",
        note: "Every frame appears on the stack, then returns a value upward. Notice the repeated calls.",
        code: `def fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)

print(fib(6))`,
      },
      {
        id: "subsets",
        title: "Backtrack over choices",
        note: "Each index is included or skipped, then undone. Depth equals the input length.",
        code: `def subsets(nums):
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
    return result

print(subsets([1, 2, 3]))`,
      },
    ],
    problems: ["fibonacci", "subsets", "generate-parentheses"],
  },
  {
    id: "greedy",
    level: 13,
    title: "Greedy Algorithms",
    tagline: "Take the best local step, prove it holds.",
    engine: "array",
    engineLabel: "Greedy visualizer",
    minutes: 24,
    icon: "bolt",
    summary:
      "Greedy solutions commit to the best-looking option at every step. They are fast and often surprising — but they only work when you can prove local choices never ruin the global optimum.",
    explanation: [
      {
        title: "Local optimum, global payoff",
        body:
          "A greedy algorithm never reconsiders. That makes it simple and usually O(n log n) or better. The hard part is justifying it: show that some optimal solution can be transformed to include your greedy choice without getting worse.",
      },
      {
        title: "Reachability and running bests",
        body:
          "Jump Game tracks the furthest index reachable so far. If the scan ever passes that boundary, the target is unreachable. Best Time to Buy/Sell tracks the minimum price seen and the best profit so far.",
      },
      {
        title: "Know when greedy fails",
        body:
          "Coin Change is the classic counterexample: taking the largest coin first is not always optimal. When a local choice can force a globally bad remainder, you likely need dynamic programming instead.",
      },
    ],
    complexity: [
      { operation: "Single greedy pass", cost: "O(n)" },
      { operation: "Sort, then scan", cost: "O(n log n)" },
      { operation: "Proof / exchange argument", cost: "the real work" },
    ],
    keyPoints: [
      "Greedy commits to each local best choice.",
      "Track reachable range or running minimum depending on the task.",
      "Greedy needs an exchange-argument proof.",
      "When greedy can strand you, switch to DP.",
    ],
    demos: [
      {
        id: "jump",
        title: "Expand the reachable window",
        note: "The reach field is the furthest index you can still arrive at. If i overtakes it, you are stuck.",
        code: `def can_jump(nums):
    reach = 0
    for i in range(len(nums)):
        if i > reach:
            return False
        reach = max(reach, i + nums[i])
    return True

print(can_jump([2, 3, 1, 1, 4]))`,
      },
    ],
    problems: ["can-jump", "max-profit"],
  },
  {
    id: "dynamic-programming",
    level: 14,
    title: "Dynamic Programming",
    tagline: "Never solve the same subproblem twice.",
    engine: "dp",
    engineLabel: "DP table visualizer",
    minutes: 42,
    icon: "grid",
    summary:
      "DP = recursion + memory. Define a state, write a recurrence, and fill a table. Watch cells light up as dependencies resolve from base cases toward the answer.",
    explanation: [
      {
        title: "Name the state precisely",
        body:
          "A state is the minimum information needed to solve a subproblem. For coin change, dp[amount] is the fewest coins for exactly that amount. For unique paths, dp[r][c] is the number of ways to reach a cell.",
      },
      {
        title: "Bottom-up is a table-filling order",
        body:
          "Start at base cases and fill the table so every dependency already exists. One-dimensional DP usually needs only the previous one or two values; two-dimensional grids fill row by row. Each cell is computed once.",
      },
      {
        title: "Optimize space after correctness",
        body:
          "Many 2D DPs only depend on the previous row, so you can compress to 1D. Get the recurrence right first, verify it against examples, and only then trade clarity for memory.",
      },
    ],
    complexity: [
      { operation: "Climbing stairs", cost: "O(n) time / O(1) space" },
      { operation: "Coin change", cost: "O(amount · coins)" },
      { operation: "Unique paths", cost: "O(m · n)" },
    ],
    keyPoints: [
      "Define a state and a recurrence before writing code.",
      "Every cell/subproblem is computed exactly once.",
      "Fill dependencies before dependents.",
      "Compress space only after the recurrence is correct.",
    ],
    demos: [
      {
        id: "coin-change",
        title: "Fill the coin table",
        note: "dp[v] stores the fewest coins for value v. Each new coin offers a cheaper path to many cells.",
        code: `def coin_change(coins, amount):
    dp = [amount + 1] * (amount + 1)
    dp[0] = 0
    for coin in coins:
        for value in range(coin, amount + 1):
            dp[value] = min(dp[value], dp[value - coin] + 1)
    return dp[amount]

print(coin_change([1, 2, 5], 11))`,
        primary: "dp",
      },
      {
        id: "unique-paths",
        title: "Fill a 2D grid",
        note: "Each cell sums its top and left neighbours. Watch the dependencies resolve.",
        code: `def unique_paths(rows, cols):
    dp = []
    for r in range(rows):
        row = [1] * cols
        dp.append(row)
    for r in range(1, rows):
        for c in range(1, cols):
            dp[r][c] = dp[r - 1][c] + dp[r][c - 1]
    return dp[rows - 1][cols - 1]

print(unique_paths(4, 5))`,
        primary: "dp",
      },
    ],
    problems: ["climb-stairs", "coin-change", "unique-paths"],
  },
  {
    id: "bit-manipulation",
    level: 15,
    title: "Bit Manipulation",
    tagline: "Sixteen tiny yes/no answers.",
    engine: "bit",
    engineLabel: "Binary visualizer",
    minutes: 25,
    icon: "binary",
    summary:
      "Integers are arrays of bits. XOR cancels duplicates, shifts move powers of two, and bit masks test or set individual flags with single instructions.",
    explanation: [
      {
        title: "AND, OR, XOR, shifts",
        body:
          "AND extracts bits (x & 1 tests parity). OR sets bits. XOR flips bits and, crucially, x ^ x = 0, so pairs cancel. Left shift multiplies by powers of two; right shift divides. Use mask = 1 << k to isolate bit k.",
      },
      {
        title: "XOR finds the lonely element",
        body:
          "In an array where every value appears twice except one, XORing all values cancels every pair, leaving the unique value. This is O(n) time and O(1) extra space, with no hash map required.",
      },
      {
        title: "Lowest set bit and counting",
        body:
          "x & -x isolates the lowest 1-bit, useful for Fenwick trees and subsets. Kernighan's trick x &= x - 1 removes that bit; repeating until zero counts set bits in time proportional to the number of ones, not the integer width.",
      },
    ],
    complexity: [
      { operation: "Test / set a bit", cost: "O(1)" },
      { operation: "Count set bits", cost: "O(number of 1s)" },
      { operation: "Space for bitmask", cost: "O(1) word" },
    ],
    keyPoints: [
      "AND masks, OR sets, XOR toggles/cancels.",
      "x ^ x == 0 makes XOR perfect for duplicate pairs.",
      "x & (x - 1) removes the lowest set bit.",
      "Shifts multiply/divide by powers of two.",
    ],
    demos: [
      {
        id: "xor",
        title: "Pairs cancel out",
        note: "The result variable is shown as binary. Each XOR flips bits; duplicate values cancel exactly.",
        code: `def single_number(nums):
    result = 0
    for value in nums:
        result = result ^ value
    return result

print(single_number([4, 1, 2, 1, 2]))`,
        primary: "result",
      },
    ],
    problems: ["single-number", "hamming-weight"],
  },
  {
    id: "advanced-structures",
    level: 16,
    title: "Advanced Structures",
    tagline: "Specialist tools for specialist work.",
    engine: "array",
    engineLabel: "Parent array visualizer",
    minutes: 32,
    icon: "nodes",
    summary:
      "Union-Find answers connectivity and merges groups in near-constant time. Tries turn shared prefixes into fast lookups. These structures reward knowing when to reach for them.",
    explanation: [
      {
        title: "Union-Find with path compression",
        body:
          "Each element points to a parent; roots represent components. Find walks to the root while flattening the path. Union links two roots, ideally by size or rank. Together, these tricks give amortized α(n) — effectively constant.",
      },
      {
        title: "Tries are prefix trees",
        body:
          "Every node represents a prefix, and edges represent characters. Looking up a word of length L costs O(L), independent of how many words are stored. Tries shine in autocomplete, spell check, and prefix queries.",
      },
      {
        title: "Choose the structure from the query",
        body:
          "Dynamic connectivity → Union-Find. Prefix search → Trie. Range sums → Fenwick/segment tree. Interval scheduling → heaps. The pattern in the query tells you the tool.",
      },
    ],
    complexity: [
      { operation: "Union-Find find", cost: "~O(1) amortized" },
      { operation: "Union", cost: "~O(1) amortized" },
      { operation: "Trie lookup", cost: "O(word length)" },
    ],
    keyPoints: [
      "Union-Find tracks connected components incrementally.",
      "Path compression + union by size keep operations near constant.",
      "A trie stores prefixes along edges, not keys at nodes.",
      "Pick advanced structures only when the query pattern demands them.",
    ],
    demos: [
      {
        id: "union-find",
        title: "Merge groups with Union-Find",
        note: "parent[i] tells you who i reports to. Path compression flattens chains as they are walked.",
        code: `parent = list(range(8))

def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x

def union(a, b):
    root_a = find(a)
    root_b = find(b)
    if root_a != root_b:
        parent[root_b] = root_a

edges = [(0, 1), (2, 3), (1, 3), (4, 5)]
for a, b in edges:
    union(a, b)

print(parent)`,
        primary: "parent",
      },
    ],
    problems: ["count-components", "words-with-prefix"],
  },
];

const topicIndex = new Map(TOPICS.map((topic) => [topic.id, topic]));
const levelIndex = new Map(LEVELS.map((level) => [level.id, level]));

export function getTopic(id) {
  return topicIndex.get(id) || null;
}

export function getLevel(id) {
  return levelIndex.get(id) || null;
}

export function getTopicsForLevel(levelId) {
  return TOPICS.filter((topic) => topic.level === levelId);
}

export function getLevelGroups() {
  return LEVELS.map((level) => ({
    ...level,
    topics: getTopicsForLevel(level.id),
  }));
}

export function totalProblemCount() {
  return TOPICS.reduce((sum, topic) => sum + topic.problems.length, 0);
}
