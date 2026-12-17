/*
   FORGE — CURRICULUM, PRACTICE SEEDS & DAILY INSPIRATION
   Provides DSA_ROADMAP, BACKEND_ROADMAP, AI_ROADMAP, LEETCODE_SEED,
   PROJECTS_SEED, QUOTES, and TIPS.
    */

function makeTopic(id, name, difficulty, theory, links, isDeep) {
  return {
    id: id,
    name: name,
    difficulty: difficulty || 'Medium',
    done: false,
    notesText: '',
    completedDate: null,
    isDeep: !!isDeep,
    content: {
      theory: theory,
      links: links || []
    }
  };
}

const DSA_ROADMAP = [
  {
    phase: 1,
    title: 'Foundations, Time Complexity & Recursion Basics',
    topics: [
      makeTopic(
        'dsa-1-1',
        'Time & Space Complexity (Big-O, Amortized)',
        'Easy',
        'Measure how runtime and memory scale with input size n rather than relying on wall-clock timing on one machine. Focus on worst-case bounds, tight bounds (Theta), and amortized analysis for dynamic arrays.',
        [
          { name: 'Big-O Cheat Sheet', url: 'https://www.bigocheatsheet.com/' },
          { name: 'CP-Algorithms Complexity', url: 'https://cp-algorithms.com/' }
        ],
        false
      ),
      makeTopic(
        'dsa-1-2',
        'Basic Recursion & Recurrence Relations',
        'Easy',
        'Every recursive function needs a clean base case and a step that moves strictly closer to termination. Practice tracing call stacks by hand and estimating work with recursion trees or the Master Theorem.',
        [
          { name: 'Recursion Guide', url: 'https://cp-algorithms.com/' },
          { name: 'LeetCode Recursion Card', url: 'https://leetcode.com/explore/learn/card/recursion-i/' }
        ],
        true
      ),
      makeTopic(
        'dsa-1-3',
        'Hashing, Frequency Maps & Prefix Sums',
        'Easy',
        'Trade extra memory for O(1) average lookups when counting occurrences or tracking cumulative states. Prefix sums turn repeated range-sum queries into constant-time subtraction once built.',
        [
          { name: 'Prefix Sum Patterns', url: 'https://leetcode.com/tag/prefix-sum/' },
          { name: 'Hash Table Practice', url: 'https://leetcode.com/tag/hash-table/' }
        ],
        false
      )
    ]
  },
  {
    phase: 2,
    title: 'Arrays, Two Pointers & Sliding Window',
    topics: [
      makeTopic(
        'dsa-2-1',
        'In-Place Array Manipulation & Kadane’s Algorithm',
        'Easy',
        'When modifying arrays without extra space, keep careful track of read and write indices so elements are not overwritten prematurely. Kadane’s algorithm tracks the best subarray ending at the current index in one pass.',
        [
          { name: 'Maximum Subarray', url: 'https://leetcode.com/problems/maximum-subarray/' },
          { name: 'Array Tag Problems', url: 'https://leetcode.com/tag/array/' }
        ],
        true
      ),
      makeTopic(
        'dsa-2-2',
        'Two Pointers on Sorted & Partitioned Sequences',
        'Medium',
        'Use opposite-end or fast-slow pointers when monotonic order or pair relationships let you discard candidates safely. Always verify boundary conditions when pointers cross or meet.',
        [
          { name: 'Two Sum II', url: 'https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/' },
          { name: 'Container With Most Water', url: 'https://leetcode.com/problems/container-with-most-water/' }
        ],
        false
      ),
      makeTopic(
        'dsa-2-3',
        'Fixed & Variable Sliding Window',
        'Medium',
        'Maintain a contiguous window [left, right] while expanding right and shrinking left only when validity breaks. Works best when adding or removing elements updates window state incrementally.',
        [
          { name: 'Sliding Window Problems', url: 'https://leetcode.com/tag/sliding-window/' },
          { name: 'Longest Substring Without Repeating Characters', url: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/' }
        ],
        true
      )
    ]
  },
  {
    phase: 3,
    title: 'Binary Search & Search on Answer Space',
    topics: [
      makeTopic(
        'dsa-3-1',
        'Classic Binary Search & Lower/Upper Bounds',
        'Easy',
        'Halve the search space cleanly using mid = low + Math.floor((high - low) / 2) to avoid overflow. Know the exact difference between first occurrence, last occurrence, and insertion index.',
        [
          { name: 'Binary Search', url: 'https://leetcode.com/problems/binary-search/' },
          { name: 'Search Insert Position', url: 'https://leetcode.com/problems/search-insert-position/' }
        ],
        false
      ),
      makeTopic(
        'dsa-3-2',
        'Binary Search on Monotonic Predicates',
        'Medium',
        'Whenever a feasibility check is monotonic across a range of answers—for example, "can we finish within D days with capacity mid?"—binary search finds the boundary cleanly.',
        [
          { name: 'Capacity To Ship Packages Within D Days', url: 'https://leetcode.com/problems/capacity-to-ship-packages-within-d-days/' },
          { name: 'Koko Eating Bananas', url: 'https://leetcode.com/problems/koko-eating-bananas/' }
        ],
        true
      )
    ]
  },
  {
    phase: 4,
    title: 'Linked Lists, Stacks, Queues & Monotonic Structures',
    topics: [
      makeTopic(
        'dsa-4-1',
        'Linked List Reversal, Cycle Detection & Dummy Nodes',
        'Medium',
        'A dummy head node removes edge cases when deleting or reordering the first node. Slow and fast pointers detect cycles and locate midpoints without extra memory.',
        [
          { name: 'Reverse Linked List', url: 'https://leetcode.com/problems/reverse-linked-list/' },
          { name: 'Linked List Cycle II', url: 'https://leetcode.com/problems/linked-list-cycle-ii/' }
        ],
        false
      ),
      makeTopic(
        'dsa-4-2',
        'Monotonic Stack & Queue Patterns',
        'Medium',
        'Keep elements in increasing or decreasing order so popped items immediately resolve their "next greater" or "next smaller" neighbor in O(n) total time.',
        [
          { name: 'Daily Temperatures', url: 'https://leetcode.com/problems/daily-temperatures/' },
          { name: 'Largest Rectangle in Histogram', url: 'https://leetcode.com/problems/largest-rectangle-in-histogram/' }
        ],
        true
      )
    ]
  },
  {
    phase: 5,
    title: 'Trees, Graphs, Backtracking & Dynamic Programming',
    topics: [
      makeTopic(
        'dsa-5-1',
        'Binary Trees, Traversals & Lowest Common Ancestor',
        'Medium',
        'Separate top-down information passing (ancestors to descendants) from bottom-up return values (subtree summaries). Practice iterative and recursive DFS alongside level-order BFS.',
        [
          { name: 'Binary Tree Level Order Traversal', url: 'https://leetcode.com/problems/binary-tree-level-order-traversal/' },
          { name: 'Lowest Common Ancestor of a Binary Tree', url: 'https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/' }
        ],
        false
      ),
      makeTopic(
        'dsa-5-2',
        'Graph BFS, DFS, Topological Sort & Shortest Paths',
        'Medium',
        'Model connections as adjacency lists and track visited state before pushing to a queue or stack to prevent duplicate work. Use Kahn’s algorithm or DFS for DAG ordering and Dijkstra for non-negative weights.',
        [
          { name: 'Course Schedule', url: 'https://leetcode.com/problems/course-schedule/' },
          { name: 'Network Delay Time', url: 'https://leetcode.com/problems/network-delay-time/' }
        ],
        true
      ),
      makeTopic(
        'dsa-5-3',
        'Backtracking & State Space Pruning',
        'Medium',
        'Build candidates incrementally, record choices, recurse, and undo the choice on return. Prune invalid branches early so dead ends do not multiply.',
        [
          { name: 'Subsets', url: 'https://leetcode.com/problems/subsets/' },
          { name: 'Permutations', url: 'https://leetcode.com/problems/permutations/' }
        ],
        false
      ),
      makeTopic(
        'dsa-5-4',
        'Dynamic Programming: 1D, Grids, Knapsack & LIS',
        'Hard',
        'Define the state clearly in words first, write the recurrence, and verify base cases before choosing memoization or bottom-up tabulation. Space optimization usually follows once transition dependencies are clear.',
        [
          { name: 'House Robber', url: 'https://leetcode.com/problems/house-robber/' },
          { name: 'Longest Increasing Subsequence', url: 'https://leetcode.com/problems/longest-increasing-subsequence/' }
        ],
        true
      )
    ]
  }
];

const BACKEND_ROADMAP = [
  {
    phase: 1,
    title: 'HTTP, Node.js Runtime & Express Foundations',
    topics: [
      makeTopic(
        'be-1-1',
        'HTTP Methods, Status Codes, Headers & REST Design',
        'Easy',
        'Use clear resource nouns, proper status codes (200, 201, 204, 400, 401, 403, 404, 409, 500), and idempotent writes where retries are expected. Keep request validation close to the boundary.',
        [
          { name: 'MDN HTTP Overview', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP' },
          { name: 'REST API Design Guide', url: 'https://restfulapi.net/' }
        ],
        false
      ),
      makeTopic(
        'be-1-2',
        'Node Event Loop, Streams & Asynchronous Error Handling',
        'Medium',
        'Avoid blocking the event loop with heavy synchronous work or unbounded in-memory buffers. Always forward async errors to centralized error middleware so unhandled rejections do not silently hang requests.',
        [
          { name: 'Node.js Event Loop Docs', url: 'https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick' },
          { name: 'Node.js Streams Guide', url: 'https://nodejs.org/api/stream.html' }
        ],
        true
      )
    ]
  },
  {
    phase: 2,
    title: 'Relational & Document Databases, Indexing & Transactions',
    topics: [
      makeTopic(
        'be-2-1',
        'Schema Modeling, Normalization & Composite Indexes',
        'Medium',
        'Model data around real query access patterns rather than guessing. Indexes speed up reads at the cost of write overhead and disk space—inspect query plans before adding more.',
        [
          { name: 'PostgreSQL Documentation', url: 'https://www.postgresql.org/docs/' },
          { name: 'MongoDB Data Modeling', url: 'https://www.mongodb.com/docs/manual/core/data-modeling-introduction/' }
        ],
        false
      ),
      makeTopic(
        'be-2-2',
        'ACID Transactions, Isolation Levels & Locking',
        'Hard',
        'Wrap multi-step state changes in transactions so partial failures leave consistent data. Understand race conditions like double-spending and use atomic updates or optimistic concurrency control.',
        [
          { name: 'Transactions & Concurrency', url: 'https://www.postgresql.org/docs/current/mvcc.html' }
        ],
        true
      )
    ]
  },
  {
    phase: 3,
    title: 'Authentication, Caching, Queues & Deployment',
    topics: [
      makeTopic(
        'be-3-1',
        'Session Auth, JWTs, Refresh Rotation & RBAC',
        'Medium',
        'Store passwords with Argon2 or bcrypt rather than fast hashes, protect cookies with HttpOnly and SameSite flags, and enforce authorization checks on every protected route.',
        [
          { name: 'OWASP Authentication Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html' }
        ],
        false
      ),
      makeTopic(
        'be-3-2',
        'Redis Caching, Rate Limiting & Background Workers',
        'Medium',
        'Use TTLs and cache invalidation rules intentionally so stale reads do not surprise users. Offload slow tasks like emails, reports, or webhooks to background workers with retries and backoff.',
        [
          { name: 'Redis Documentation', url: 'https://redis.io/docs/latest/' }
        ],
        true
      )
    ]
  }
];

const AI_ROADMAP = [
  {
    phase: 1,
    title: 'Data Wrangling, Linear Algebra & Classical ML',
    topics: [
      makeTopic(
        'ai-1-1',
        'NumPy Vectorization, Pandas Pipelines & Clean Splits',
        'Easy',
        'Vectorized array operations avoid slow Python loops on tabular data. Split train, validation, and test sets before fitting scalers or imputers so information does not leak across folds.',
        [
          { name: 'NumPy User Guide', url: 'https://numpy.org/doc/stable/user/' },
          { name: 'Pandas Documentation', url: 'https://pandas.pydata.org/docs/' }
        ],
        false
      ),
      makeTopic(
        'ai-1-2',
        'Supervised Learning, Regularization & Evaluation Metrics',
        'Medium',
        'Match evaluation metrics to the cost of false positives and false negatives—accuracy alone is misleading on imbalanced datasets. Start with a simple baseline model before tuning complex ensembles.',
        [
          { name: 'Scikit-Learn User Guide', url: 'https://scikit-learn.org/stable/user_guide.html' }
        ],
        true
      )
    ]
  },
  {
    phase: 2,
    title: 'Neural Networks, Embeddings & Practical LLM Systems',
    topics: [
      makeTopic(
        'ai-2-1',
        'Backpropagation, Gradient Descent & Attention Basics',
        'Medium',
        'Understand how loss gradients update weights, why learning rate schedules and normalization matter, and how self-attention routes context across tokens.',
        [
          { name: 'PyTorch Tutorials', url: 'https://pytorch.org/tutorials/' }
        ],
        false
      ),
      makeTopic(
        'ai-2-2',
        'Chunking, Embeddings, Retrieval (RAG) & Grounded Evals',
        'Medium',
        'Good retrieval depends heavily on clean document parsing, sensible chunk boundaries, and testing against realistic questions. Measure retrieval hit rate and answer faithfulness rather than relying on vibes.',
        [
          { name: 'Hugging Face LLM Course', url: 'https://huggingface.co/learn/llm-course' }
        ],
        true
      )
    ]
  }
];

const LEETCODE_SEED = [
  { id: 'lc-1', name: 'Two Sum', difficulty: 'Easy', pattern: 'Hashing', solved: false, favorite: false, url: 'https://leetcode.com/problems/two-sum/' },
  { id: 'lc-2', name: 'Best Time to Buy and Sell Stock', difficulty: 'Easy', pattern: 'Arrays & Kadane', solved: false, favorite: false, url: 'https://leetcode.com/problems/best-time-to-buy-and-sell-stock/' },
  { id: 'lc-3', name: 'Longest Substring Without Repeating Characters', difficulty: 'Medium', pattern: 'Sliding Window', solved: false, favorite: false, url: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/' },
  { id: 'lc-4', name: 'Container With Most Water', difficulty: 'Medium', pattern: 'Two Pointers', solved: false, favorite: false, url: 'https://leetcode.com/problems/container-with-most-water/' },
  { id: 'lc-5', name: '3Sum', difficulty: 'Medium', pattern: 'Two Pointers', solved: false, favorite: false, url: 'https://leetcode.com/problems/3sum/' },
  { id: 'lc-6', name: 'Binary Search', difficulty: 'Easy', pattern: 'Binary Search', solved: false, favorite: false, url: 'https://leetcode.com/problems/binary-search/' },
  { id: 'lc-7', name: 'Koko Eating Bananas', difficulty: 'Medium', pattern: 'Binary Search', solved: false, favorite: false, url: 'https://leetcode.com/problems/koko-eating-bananas/' },
  { id: 'lc-8', name: 'Daily Temperatures', difficulty: 'Medium', pattern: 'Monotonic Stack', solved: false, favorite: false, url: 'https://leetcode.com/problems/daily-temperatures/' },
  { id: 'lc-9', name: 'Course Schedule', difficulty: 'Medium', pattern: 'Graphs', solved: false, favorite: false, url: 'https://leetcode.com/problems/course-schedule/' },
  { id: 'lc-10', name: 'House Robber', difficulty: 'Medium', pattern: 'Dynamic Programming', solved: false, favorite: false, url: 'https://leetcode.com/problems/house-robber/' },
  { id: 'lc-11', name: 'Longest Increasing Subsequence', difficulty: 'Medium', pattern: 'Dynamic Programming', solved: false, favorite: false, url: 'https://leetcode.com/problems/longest-increasing-subsequence/' },
  { id: 'lc-12', name: 'Trapping Rain Water', difficulty: 'Hard', pattern: 'Two Pointers', solved: false, favorite: false, url: 'https://leetcode.com/problems/trapping-rain-water/' }
];

function makeProject(id, name, difficulty, requirements) {
  return {
    id: id,
    name: name,
    difficulty: difficulty,
    status: 'not-started',
    completion: 0,
    checklist: requirements.map(function () { return false; }),
    github: '',
    notes: '',
    requirements: requirements
  };
}

const PROJECTS_SEED = {
  dsa: [
    makeProject('proj-dsa-1', 'Expression Evaluator & Undo/Redo Engine', 'Medium', [
      'Tokenize numbers, parentheses, and +, -, *, / operators',
      'Convert infix to postfix with operator precedence',
      'Support step-by-step undo and redo history'
    ]),
    makeProject('proj-dsa-2', 'Campus Route & Delivery Optimizer', 'Hard', [
      'Parse weighted directed graph nodes and edges',
      'Implement shortest path and cycle detection',
      'Compare runtime on sparse vs. dense test graphs'
    ]),
    makeProject('proj-dsa-3', 'Custom LRU & TTL Cache', 'Medium', [
      'Support O(1) get and put operations',
      'Expire stale entries cleanly by timestamp',
      'Write unit tests for capacity eviction edge cases'
    ])
  ],
  backend: [
    makeProject('proj-be-1', 'Task & Habit REST API with Auth', 'Medium', [
      'Implement registration, login, and protected endpoints',
      'Validate payloads and return structured error responses',
      'Persist records in a database with pagination'
    ]),
    makeProject('proj-be-2', 'Rate-Limited URL Shortener & Analytics', 'Medium', [
      'Generate collision-safe short codes and redirect (302)',
      'Track click counts and recent referrers per link',
      'Add per-IP rate limiting and health check route'
    ]),
    makeProject('proj-be-3', 'Webhook Delivery Worker with Retries', 'Hard', [
      'Enqueue outbound events durably in a queue',
      'Sign payloads with HMAC and retry with backoff',
      'Isolate permanently failed jobs in a dead-letter list'
    ])
  ],
  ai: [
    makeProject('proj-ai-1', 'Tabular Churn / Score Predictor', 'Easy', [
      'Clean missing values and build a reproducible pipeline',
      'Compare a baseline classifier against tree/linear models',
      'Evaluate precision, recall, and ROC-AUC on held-out data'
    ]),
    makeProject('proj-ai-2', 'Course Notes Q&A with Citations', 'Medium', [
      'Split markdown or text notes into overlapping chunks',
      'Retrieve top matching passages for user questions',
      'Show source snippets alongside every generated answer'
    ]),
    makeProject('proj-ai-3', 'Evaluation Harness for Prompt Changes', 'Hard', [
      'Curate 25+ test cases covering tricky edge prompts',
      'Score outputs on structure, accuracy, and latency',
      'Log score diffs before and after prompt edits'
    ])
  ]
};

const QUOTES = [
  'Small, honest sessions done consistently beat heroic cramming every single time.',
  'Clarity comes from writing down what you think you know and testing where it breaks.',
  'Ship a working slice first, then sharpen the edges once you see real behavior.',
  'Confusion is usually a sign you are right at the boundary of your current mental model.',
  'Good engineering is mostly careful trade-offs, clean boundaries, and patience while debugging.'
];

const TIPS = {
  focus: [
    'Pick one specific outcome before starting a timer—like "trace two BFS problems and write the loop from scratch."',
    'Close extra tabs for one block so your working memory stays on the problem in front of you.'
  ],
  dsa: [
    'Before writing code, trace two small examples by hand—including an empty or single-element case.',
    'After solving a problem, write a three-line summary of the invariant or key insight in your notes.'
  ],
  backend: [
    'Check what happens on duplicate requests, invalid input types, and missing auth tokens before moving on.',
    'Log enough context (request ID, status, duration) to debug an issue without guessing.'
  ],
  ai: [
    'Always compare a simple baseline against a fancier approach using the exact same validation split.',
    'Inspect actual error cases by hand—aggregate metrics hide systematic blind spots.'
  ]
};