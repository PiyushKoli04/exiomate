import { examplesFrom, hints, makeStarter } from "../problems/_helpers.js";
import { prepareTrack } from "./_build.js";

export const CYBERSECURITY_TRACK_ID = "cybersecurity";

const levels = [
  { id: 1, name: "Foundations", color: "#B56576", description: "Think in assets, threats and impact before tools." },
  { id: 2, name: "Passwords & Hashing", color: "#A85C6D", description: "Store and verify secrets without leaking them." },
  { id: 3, name: "Cryptography", color: "#8E6C8A", description: "Confidentiality has rules; learn the safe defaults." },
  { id: 4, name: "Web Security", color: "#6E7FA8", description: "Validate input and deny dangerous paths." },
  { id: 5, name: "Network Basics", color: "#4E8FBF", description: "Reason about addresses, ranges and exposure." },
  { id: 6, name: "Log Analysis", color: "#3B82A0", description: "Turn noisy lines into a defensible signal." },
  { id: 7, name: "Secure Coding", color: "#2A9D8F", description: "Make the safe input the valid one." },
  { id: 8, name: "Blue Team Capstone", color: "#E8591C", description: "Triage events into an incident picture." },
];

const topics = [
  {
    id: "cyber-foundations",
    level: 1,
    title: "Assets, Threats & Impact",
    tagline: "Name what you protect before naming the attack.",
    engine: "flow",
    engineLabel: "Risk flow",
    minutes: 20,
    icon: "shield",
    summary:
      "Defensive security starts with an asset inventory and a simple risk language. Score impact, limit privileges, and keep every decision explainable.",
    explanation: [
      {
        title: "Confidentiality, integrity, availability",
        body:
          "The CIA triad asks three questions: who may read this, who may change it, and can the people who need it still reach it? Every defensive control should map to at least one answer. A control that maps to none is probably ceremony.",
      },
      {
        title: "Risk is impact times likelihood",
        body:
          "A backup tape in a locked room and a production database exposed to the internet do not carry the same risk, even if both hold personal data. Score the asset, then the exposure. That ordering keeps effort proportional.",
      },
      {
        title: "Least privilege is a habit",
        body:
          "Give each person and service the smallest permission set that completes the job. Denied permissions should be visible and recorded, not silently ignored. This is how you stop a small mistake from becoming a broad breach.",
      },
    ],
    complexity: [
      { operation: "Label one event", cost: "O(1)" },
      { operation: "Review n permissions", cost: "O(n)" },
      { operation: "Threat-model one feature", cost: "Human time" },
    ],
    keyPoints: [
      "Name the asset before the attack.",
      "Map every control to CIA.",
      "Score exposure before spending effort.",
      "Deny by default and record the denial.",
    ],
    demos: [
      {
        id: "risk-labels",
        title: "Score risk without drama",
        note: "The same scoring function produces a calm, consistent label for each exposure score.",
        code: `def risk_level(score):
    if score >= 80:
        return "critical"
    if score >= 60:
        return "high"
    if score >= 30:
        return "medium"
    return "low"

for score in [95, 72, 44, 12]:
    print(f"{score} -> {risk_level(score)}")`,
      },
    ],
    problems: ["cy-risk-level", "cy-denied-permissions"],
  },
  {
    id: "cyber-passwords",
    level: 2,
    title: "Passwords & Hashing",
    tagline: "Verify secrets without storing them.",
    engine: "hash",
    engineLabel: "Hash table",
    minutes: 26,
    icon: "lock",
    summary:
      "Passwords are verified, not decrypted. Learn to score a password's strength honestly and redact secrets before they reach a log.",
    explanation: [
      {
        title: "Hash, never store",
        body:
          "A password hash is a one-way fingerprint. A login compares a freshly computed hash with the stored one. If a database leaks, the attacker still has to guess. Plaintext storage removes that work entirely.",
      },
      {
        title: "Length beats cleverness",
        body:
          "A long passphrase usually has more guessing resistance than a short string with a few symbol substitutions. Strength checks should encourage length while still requiring basic variety.",
      },
      {
        title: "Redact before logging",
        body:
          "Logs travel to places you do not control. Redact tokens, passwords and session identifiers at the boundary. A safe log line can still say which account failed without printing the secret.",
      },
    ],
    complexity: [
      { operation: "Inspect one character", cost: "O(1)" },
      { operation: "Score a password", cost: "O(length)" },
      { operation: "Hash a password", cost: "Deliberately slow" },
    ],
    keyPoints: [
      "Never store or log a plaintext password.",
      "Strength is mostly length plus variety.",
      "Redact at the logging boundary.",
      "Slow hashes are a feature, not a bug.",
    ],
    demos: [
      {
        id: "mask-secret",
        title: "Redact a secret",
        note: "Only the first two characters survive. The rest becomes a fixed mask, never the original suffix.",
        code: `def mask_secret(secret):
    if len(secret) <= 2:
        return "*" * len(secret)
    masked = ""
    for i in range(len(secret) - 2):
        masked += "*"
    return secret[:2] + masked

print(mask_secret("token-123456"))`,
      },
    ],
    problems: ["cy-password-strength", "cy-mask-secret"],
  },
  {
    id: "cyber-crypto",
    level: 3,
    title: "Cryptography Basics",
    tagline: "Understand the shift before you trust the cipher.",
    engine: "array",
    engineLabel: "Character shift",
    minutes: 26,
    icon: "key",
    summary:
      "Classical ciphers are not secure, but they teach the mechanics of substitution. Use them to reason about keys, reversibility and why modern defaults matter.",
    explanation: [
      {
        title: "A cipher is a reversible transform",
        body:
          "Encryption takes plaintext and a key, then produces ciphertext. Decryption reverses it with the same key. A Caesar shift is only a toy because the key space has 25 useful values.",
      },
      {
        title: "Preserve the alphabet",
        body:
          "When shifting letters, wrap from z back to a. Uppercase and lowercase are separate alphabets. Punctuation, spaces and digits pass through unchanged so the message stays readable.",
      },
      {
        title: "Never invent production crypto",
        body:
          "Use well-reviewed libraries and authenticated modes. This module exists to build intuition, not to encourage custom encryption. The defensive move is to recognise the toy and choose a standard.",
      },
    ],
    complexity: [
      { operation: "Shift one character", cost: "O(1)" },
      { operation: "Encrypt n characters", cost: "O(n)" },
      { operation: "Caesar key space", cost: "25 shifts" },
    ],
    keyPoints: [
      "Keys make the transform reversible.",
      "Wrap the alphabet deliberately.",
      "Case and punctuation are separate decisions.",
      "Use standard crypto in production.",
    ],
    demos: [
      {
        id: "caesar-demo",
        title: "Shift a message",
        note: "Each letter moves two places. The wrap from z to b is the only tricky part.",
        code: `def caesar(text, shift):
    out = []
    for ch in text:
        if ch.isalpha():
            base = ord("a")
            if "A" <= ch <= "Z":
                base = ord("A")
            out.append(chr((ord(ch) - base + shift) % 26 + base))
        else:
            out.append(ch)
    return "".join(out)

print(caesar("Attack at dawn!", 2))`,
      },
    ],
    problems: ["cy-caesar-shift"],
  },
  {
    id: "cyber-web",
    level: 4,
    title: "Web Input & Injection",
    tagline: "Treat every field as hostile until validated.",
    engine: "flow",
    engineLabel: "Input pipeline",
    minutes: 24,
    icon: "globe",
    summary:
      "Injection happens when data is interpreted as code. The defensive pattern is an allow-list: accept the shape you expect and reject the rest at the boundary.",
    explanation: [
      {
        title: "Data is not code",
        body:
          "SQL, HTML and shell commands all mix data with syntax. If user input can cross that boundary unescaped, the interpreter may execute it. Parameterised queries and output encoding keep the two separate.",
      },
      {
        title: "Prefer allow-lists",
        body:
          "Blocking a list of bad characters is a moving target. Defining the exact characters and length you expect is easier to test and easier to explain. Reject everything outside the rule.",
      },
      {
        title: "Defence in depth",
        body:
          "Client-side checks improve feedback, but the server must validate again. Logs and rate limits catch what validation misses. No single control is the whole answer.",
      },
    ],
    complexity: [
      { operation: "Check one input", cost: "O(length)" },
      { operation: "Allow-list username", cost: "O(length)" },
      { operation: "Escape output", cost: "O(length)" },
    ],
    keyPoints: [
      "Keep data out of executable syntax.",
      "Allow-list beats deny-list.",
      "Validate again on the server.",
      "Reject early with a clear reason.",
    ],
    demos: [
      {
        id: "safe-input",
        title: "Reject dangerous input",
        note: "A small set of structural characters is enough to flag a value for review.",
        code: `def is_safe_input(value):
    lowered = value.lower()
    for token in ["'", '"', ";", "--", "<script"]:
        if token in lowered:
            return False
    return True

for value in ["alice", "a'; DROP TABLE users", "bob--"]:
    print(f"{value!r} -> {is_safe_input(value)}")`,
      },
    ],
    problems: ["cy-is-safe-input"],
  },
  {
    id: "cyber-network",
    level: 5,
    title: "Network Address Ranges",
    tagline: "Know which addresses should never face the internet.",
    engine: "array",
    engineLabel: "Octet array",
    minutes: 24,
    icon: "network",
    summary:
      "Private address ranges keep internal traffic internal. Parse an address into octets and test the documented ranges instead of pattern-matching the string.",
    explanation: [
      {
        title: "IPv4 is four octets",
        body:
          "An address such as 192.168.1.10 is four numbers separated by dots. Convert them to integers first; string prefixes like '192.16' also match '192.160' and lead to wrong decisions.",
      },
      {
        title: "The private ranges",
        body:
          "RFC 1918 reserves 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16. For a quick check: first octet 10, or 172 with second octet 16–31, or 192.168 with second octet 168.",
      },
      {
        title: "Private is not automatically safe",
        body:
          "A private address is not routable on the public internet, but it can still be exposed through a misconfigured gateway. Treat the range as a routing fact, not a security guarantee.",
      },
    ],
    complexity: [
      { operation: "Split an address", cost: "O(1)" },
      { operation: "Check one range", cost: "O(1)" },
      { operation: "Scan n addresses", cost: "O(n)" },
    ],
    keyPoints: [
      "Parse octets before comparing.",
      "Memorise the three RFC 1918 blocks.",
      "A private address still needs controls.",
      "Never trust a string prefix alone.",
    ],
    demos: [
      {
        id: "private-range",
        title: "Classify addresses",
        note: "Integer comparisons make the range check exact.",
        code: `def is_private_ip(ip):
    parts = ip.split(".")
    if len(parts) != 4:
        return False
    first = int(parts[0])
    second = int(parts[1])
    return first == 10 or (first == 172 and second >= 16 and second <= 31) or (first == 192 and second == 168)

for ip in ["10.0.0.1", "172.20.4.8", "8.8.8.8"]:
    print(f"{ip} -> {is_private_ip(ip)}")`,
      },
    ],
    problems: ["cy-is-private-ip"],
  },
  {
    id: "cyber-logs",
    level: 6,
    title: "Log Analysis",
    tagline: "Find the signal in repetitive lines.",
    engine: "array",
    engineLabel: "Log lines",
    minutes: 22,
    icon: "list",
    summary:
      "Logs are evidence. Normalise case, look for paired signals and count before you conclude. A single failed login is noise; a burst is a question.",
    explanation: [
      {
        title: "Normalise before searching",
        body:
          "Log formats vary: FAILED, Failed and failed should all match. Lowercase each line once, then apply the same predicate. This keeps the rule testable.",
      },
      {
        title: "Require more than one signal",
        body:
          "The word 'error' alone may appear in a healthy startup. Pair it with the event you care about, such as login and failure. A conjunction reduces false positives.",
      },
      {
        title: "Count, then investigate",
        body:
          "A count is not an incident. It is a reason to look at the source addresses, timing and affected accounts. Keep the first pass mechanical so the second pass can be judgement.",
      },
    ],
    complexity: [
      { operation: "Inspect one line", cost: "O(line length)" },
      { operation: "Scan n lines", cost: "O(total text)" },
      { operation: "Count matching events", cost: "O(n)" },
    ],
    keyPoints: [
      "Normalise case before matching.",
      "Pair signals to reduce noise.",
      "A count starts an investigation.",
      "Keep the first pass deterministic.",
    ],
    demos: [
      {
        id: "failed-logins",
        title: "Count failed logins",
        note: "Each line is lowercased and checked for both 'login' and 'fail'.",
        code: `def failed_login_count(lines):
    count = 0
    for line in lines:
        lowered = line.lower()
        if "fail" in lowered and "login" in lowered:
            count += 1
    return count

lines = ["LOGIN OK alice", "LOGIN FAILED bob", "login failed carol", "disk ok"]
print(failed_login_count(lines))`,
      },
    ],
    problems: ["cy-failed-login-count"],
  },
  {
    id: "cyber-secure-coding",
    level: 7,
    title: "Secure Input Rules",
    tagline: "Make the valid shape explicit and testable.",
    engine: "flow",
    engineLabel: "Validation flow",
    minutes: 20,
    icon: "code",
    summary:
      "A username rule is a small contract. State the length, the first character and the allowed set, then test the boundaries and the rejected characters.",
    explanation: [
      {
        title: "Write the contract down",
        body:
          "Before writing code, say the rule in one sentence: 3–16 characters, starts with a letter, then letters, digits or underscore. Every branch in the function should map to part of that sentence.",
      },
      {
        title: "Test the boundaries",
        body:
          "Length 2 and length 17 must fail. A leading digit must fail. A dash in the middle must fail. Boundary tests catch the off-by-one mistakes that happy-path tests miss.",
      },
      {
        title: "Fail closed",
        body:
          "If the input is missing or the wrong type, return false rather than guessing. Validation should be boring, total and easy to audit.",
      },
    ],
    complexity: [
      { operation: "Check length", cost: "O(1)" },
      { operation: "Inspect n characters", cost: "O(n)" },
      { operation: "Validate username", cost: "O(n)" },
    ],
    keyPoints: [
      "State the rule before coding it.",
      "Test both boundaries.",
      "Fail closed on unexpected input.",
      "Keep validation separate from storage.",
    ],
    demos: [
      {
        id: "username-rule",
        title: "Validate a username",
        note: "The first character and the remaining characters obey different rules.",
        code: `def is_valid_username(name):
    if len(name) < 3 or len(name) > 16:
        return False
    if not name[0].isalpha():
        return False
    for ch in name[1:]:
        if not (ch.isalnum() or ch == "_"):
            return False
    return True

for name in ["ada_99", "9ada", "ab", "grace_hopper"]:
    print(f"{name} -> {is_valid_username(name)}")`,
      },
    ],
    problems: ["cy-valid-username"],
  },
  {
    id: "cyber-capstone",
    level: 8,
    title: "Capstone: Triage Events",
    tagline: "Turn a list of events into a severity picture.",
    engine: "hash",
    engineLabel: "Severity table",
    minutes: 30,
    icon: "award",
    summary:
      "The capstone is deliberately small: parse each event, extract its severity, and count. The value is in the shape of the result and the discipline of ignoring malformed input.",
    explanation: [
      {
        title: "Parse at one boundary",
        body:
          "Events arrive as 'severity: message'. Partition on the first colon so a message may contain more colons. Strip the severity, lowercase it and reject empty values.",
      },
      {
        title: "Count with a dictionary",
        body:
          "The output is a dictionary of severity to count. Use `get(key, 0) + 1`. The dictionary is both the state and the final answer, which keeps the function short.",
      },
      {
        title: "Malformed input is normal",
        body:
          "Real feeds contain blank lines and truncated records. Skip them deliberately rather than crashing. A triage tool that fails on one bad line is not a triage tool.",
      },
    ],
    complexity: [
      { operation: "Parse one event", cost: "O(line length)" },
      { operation: "Triage n events", cost: "O(n)" },
      { operation: "Lookup a severity count", cost: "O(1)" },
    ],
    keyPoints: [
      "Partition once at the data boundary.",
      "Use a dictionary for grouped counts.",
      "Skip malformed records deliberately.",
      "Return a predictable shape.",
    ],
    demos: [
      {
        id: "triage-demo",
        title: "Count by severity",
        note: "Malformed events disappear; valid ones increment exactly one bucket.",
        code: `def triage(events):
    counts = {}
    for event in events:
        severity, sep, message = event.partition(":")
        key = severity.strip().lower()
        if not sep or not key:
            continue
        counts[key] = counts.get(key, 0) + 1
    return counts

print(triage(["critical: disk full", "high: login burst", "critical: firewall", "broken"]))`,
      },
    ],
    problems: ["cy-triage-events"],
  },
];

const problems = [
  {
    id: "cy-risk-level",
    topicId: "cyber-foundations",
    title: "Risk Level",
    difficulty: "easy",
    estimatedMinutes: 10,
    tags: ["conditions", "security"],
    prompt: [
      "Classify an exposure score into a risk label.",
      "Return <code>critical</code> at 80 or above, <code>high</code> at 60 or above, <code>medium</code> at 30 or above, and <code>low</code> otherwise.",
    ],
    constraints: ["0 ≤ score ≤ 100"],
    functionName: "risk_level",
    starter: makeStarter("risk_level", ["score"], ["# Check the highest band first."]),
    tests: [
      { args: [95], expected: "critical" },
      { args: [72], expected: "high" },
      { args: [44], expected: "medium" },
      { args: [12], expected: "low" },
    ],
    hints: hints(
      "The bands are ordered. The first match must be the highest one.",
      "Four early returns are enough; no nested conditions are needed.",
      "if score >= 80: return 'critical'\nif score >= 60: return 'high'\nif score >= 30: return 'medium'\nreturn 'low'",
      "if score >= 80:\n    return \"critical\""
    ),
    solution: `def risk_level(score):
    if score >= 80:
        return "critical"
    if score >= 60:
        return "high"
    if score >= 30:
        return "medium"
    return "low"`,
    visual: { engine: "flow", primary: "score", ghostLabel: "First matching band wins" },
  },
  {
    id: "cy-denied-permissions",
    topicId: "cyber-foundations",
    title: "Denied Permissions",
    difficulty: "easy",
    estimatedMinutes: 14,
    tags: ["lists", "least-privilege", "security"],
    prompt: [
      "Given the permissions an account is allowed to use and the permissions it requested, return the requested permissions that are denied.",
      "Keep the original request order and do not include duplicates unless they were requested twice.",
    ],
    constraints: ["0 ≤ allowed.length, requested.length ≤ 10,000"],
    functionName: "denied_permissions",
    starter: makeStarter("denied_permissions", ["allowed", "requested"], ["# Compare each request against the allow-list."]),
    tests: [
      { args: [["read", "write"], ["read", "delete", "write"]], expected: ["delete"] },
      { args: [["read"], []], expected: [] },
      { args: [[], ["admin", "deploy"]], expected: ["admin", "deploy"] },
    ],
    hints: hints(
      "You are filtering the requested list, not modifying it.",
      "Membership in the allowed list is the predicate. Preserve order by looping requested.",
      "denied = []\nfor permission in requested:\n    if permission not in allowed:\n        denied.append(permission)\nreturn denied",
      "if permission not in allowed:\n    denied.append(permission)"
    ),
    solution: `def denied_permissions(allowed, requested):
    denied = []
    for permission in requested:
        if permission not in allowed:
            denied.append(permission)
    return denied`,
    visual: { engine: "array", primary: "denied", ghostLabel: "Keep only denied requests" },
  },
  {
    id: "cy-password-strength",
    topicId: "cyber-passwords",
    title: "Password Strength",
    difficulty: "medium",
    estimatedMinutes: 18,
    tags: ["strings", "security", "conditions"],
    prompt: [
      "Score a password as <code>weak</code>, <code>fair</code> or <code>strong</code>.",
      "A password is weak below 8 characters or without a digit. It is strong at 12 or more characters with a digit. Otherwise it is fair.",
    ],
    constraints: ["0 ≤ password.length ≤ 10,000", "Password contains printable characters"],
    functionName: "password_strength",
    starter: makeStarter("password_strength", ["password"], ["# Find the digit first, then apply the length bands."]),
    tests: [
      { args: ["short"], expected: "weak" },
      { args: ["abcdefgh"], expected: "weak" },
      { args: ["abcdefg1"], expected: "fair" },
      { args: ["longpassword1"], expected: "strong" },
    ],
    hints: hints(
      "Two properties matter: length and whether a digit exists.",
      "Compute `has_digit` in one loop, then use the length bands. Keep the weak cases first.",
      "if len(password) < 8: return 'weak'\nhas_digit = False\nfor ch in password:\n    if ch.isdigit(): has_digit = True\nif not has_digit: return 'weak'\nif len(password) >= 12: return 'strong'\nreturn 'fair'",
      "if len(password) >= 12 and has_digit:\n    return \"strong\""
    ),
    solution: `def password_strength(password):
    if len(password) < 8:
        return "weak"
    has_digit = False
    for ch in password:
        if ch.isdigit():
            has_digit = True
    if not has_digit:
        return "weak"
    if len(password) >= 12:
        return "strong"
    return "fair"`,
    visual: { engine: "array", primary: "password", initial: ["p", "a", "s", "s", "1"], ghostLabel: "Inspect each character once" },
  },
  {
    id: "cy-mask-secret",
    topicId: "cyber-passwords",
    title: "Redact a Secret",
    difficulty: "easy",
    estimatedMinutes: 12,
    tags: ["strings", "logging", "security"],
    prompt: [
      "Return a redacted version of a secret: keep the first two characters and replace every remaining character with <code>*</code>.",
      "If the secret has two characters or fewer, replace all of them with <code>*</code>. Never return the original secret.",
    ],
    constraints: ["0 ≤ secret.length ≤ 10,000"],
    functionName: "mask_secret",
    starter: makeStarter("mask_secret", ["secret"], ["# Build the mask; do not slice the original suffix."]),
    tests: [
      { args: ["token123"], expected: "to******" },
      { args: ["ab"], expected: "**" },
      { args: [""], expected: "" },
      { args: ["x"], expected: "*" },
    ],
    hints: hints(
      "For a long secret, the visible prefix is always two characters.",
      "The mask length is `len(secret) - 2`. Short secrets are entirely masked.",
      "if len(secret) <= 2:\n    return '*' * len(secret)\nreturn secret[:2] + '*' * (len(secret) - 2)",
      "return secret[:2] + \"*\" * (len(secret) - 2)"
    ),
    solution: `def mask_secret(secret):
    if len(secret) <= 2:
        return "*" * len(secret)
    mask = ""
    for i in range(len(secret) - 2):
        mask += "*"
    return secret[:2] + mask`,
    visual: { engine: "array", primary: "mask", initial: ["t", "o", "k", "e", "n"], ghostLabel: "Replace everything after the prefix" },
  },
  {
    id: "cy-caesar-shift",
    topicId: "cyber-crypto",
    title: "Caesar Shift",
    difficulty: "medium",
    estimatedMinutes: 20,
    tags: ["strings", "ciphers", "ascii"],
    prompt: [
      "Shift every letter in <code>text</code> forward by <code>shift</code> positions, wrapping from z to a.",
      "Preserve uppercase and lowercase, and leave digits, spaces and punctuation unchanged.",
    ],
    constraints: ["0 ≤ text.length ≤ 100,000", "0 ≤ shift ≤ 25"],
    functionName: "caesar",
    starter: makeStarter("caesar", ["text", "shift"], ["# Choose the alphabet base per character, then wrap."]),
    tests: [
      { args: ["abc", 1], expected: "bcd" },
      { args: ["xyz", 2], expected: "zab" },
      { args: ["Attack at dawn!", 2], expected: "Cvvcem cv fcyp!" },
    ],
    hints: hints(
      "Uppercase and lowercase wrap within their own alphabets.",
      "Use ord and chr with `(code - base + shift) % 26 + base`.",
      "for ch in text:\n    if ch.isalpha():\n        base = ord('a')\n        if 'A' <= ch <= 'Z': base = ord('A')\n        out.append(chr((ord(ch) - base + shift) % 26 + base))\n    else:\n        out.append(ch)",
      "base = ord(\"A\") if \"A\" <= ch <= \"Z\" else ord(\"a\")"
    ),
    solution: `def caesar(text, shift):
    out = []
    for ch in text:
        if ch.isalpha():
            base = ord("a")
            if "A" <= ch <= "Z":
                base = ord("A")
            out.append(chr((ord(ch) - base + shift) % 26 + base))
        else:
            out.append(ch)
    return "".join(out)`,
    visual: { engine: "array", primary: "out", initial: ["a", "t", "t", "a", "c", "k"], ghostLabel: "Shift each letter, wrap at z" },
  },
  {
    id: "cy-is-safe-input",
    topicId: "cyber-web",
    title: "Flag Unsafe Input",
    difficulty: "medium",
    estimatedMinutes: 16,
    tags: ["strings", "validation", "web-security"],
    prompt: [
      "Return false when an input contains any of these structural tokens: a single quote, a double quote, a semicolon, two consecutive dashes, or the substring <code>&lt;script</code>.",
      "Matching is case-insensitive. Return true otherwise.",
    ],
    constraints: ["0 ≤ value.length ≤ 100,000"],
    functionName: "is_safe_input",
    starter: makeStarter("is_safe_input", ["value"], ["# Lowercase once, then test each structural token."]),
    tests: [
      { args: ["alice"], expected: true },
      { args: ["a'; DROP TABLE users"], expected: false },
      { args: ["bob--"], expected: false },
      { args: ["<SCRIPT>alert(1)</SCRIPT>"], expected: false },
    ],
    hints: hints(
      "The input has a token list to check against after normalising case.",
      "Lowercase the value once. Return false as soon as one token is present.",
      "lowered = value.lower()\nfor token in [\"'\", '\"', ';', '--', '<script']:\n    if token in lowered:\n        return False\nreturn True",
      "if token in lowered:\n    return False"
    ),
    solution: `def is_safe_input(value):
    lowered = value.lower()
    for token in ["'", '"', ";", "--", "<script"]:
        if token in lowered:
            return False
    return True`,
    visual: { engine: "flow", primary: "value", ghostLabel: "Stop at the first unsafe token" },
  },
  {
    id: "cy-is-private-ip",
    topicId: "cyber-network",
    title: "Private IP Check",
    difficulty: "medium",
    estimatedMinutes: 18,
    tags: ["strings", "networking", "validation"],
    prompt: [
      "Return true when an IPv4 address belongs to a private RFC 1918 range: 10.0.0.0/8, 172.16.0.0/12 or 192.168.0.0/16.",
      "Return false for other addresses and for strings that do not contain exactly four dot-separated parts.",
    ],
    constraints: ["0 ≤ ip.length ≤ 64", "The input is an IPv4-style string"],
    functionName: "is_private_ip",
    starter: makeStarter("is_private_ip", ["ip"], ["# Split first, then compare integer octets."]),
    tests: [
      { args: ["10.0.0.1"], expected: true },
      { args: ["172.20.4.8"], expected: true },
      { args: ["172.32.0.1"], expected: false },
      { args: ["192.168.1.1"], expected: true },
      { args: ["8.8.8.8"], expected: false },
    ],
    hints: hints(
      "String prefixes are not enough. Parse the octets as integers.",
      "For 172.x.y.z, the second octet must be between 16 and 31 inclusive.",
      "parts = ip.split('.')\nif len(parts) != 4: return False\nfirst = int(parts[0])\nsecond = int(parts[1])\nreturn first == 10 or (first == 172 and second >= 16 and second <= 31) or (first == 192 and second == 168)",
      "first == 172 and 16 <= second <= 31"
    ),
    solution: `def is_private_ip(ip):
    parts = ip.split(".")
    if len(parts) != 4:
        return False
    first = int(parts[0])
    second = int(parts[1])
    return first == 10 or (first == 172 and second >= 16 and second <= 31) or (first == 192 and second == 168)`,
    visual: { engine: "array", primary: "parts", initial: ["192", "168", "1", "10"], ghostLabel: "Compare parsed octets" },
  },
  {
    id: "cy-failed-login-count",
    topicId: "cyber-logs",
    title: "Count Failed Logins",
    difficulty: "easy",
    estimatedMinutes: 12,
    tags: ["logs", "strings", "counting"],
    prompt: [
      "Given log lines, count the lines that contain both <code>login</code> and <code>fail</code>, ignoring case.",
      "Return the count as an integer. A line must contain both signals, not either one alone.",
    ],
    constraints: ["0 ≤ lines.length ≤ 100,000", "Each line is a single log record"],
    functionName: "failed_login_count",
    starter: makeStarter("failed_login_count", ["lines"], ["# Lowercase each line, then require both signals."]),
    tests: [
      { args: [["LOGIN OK alice", "LOGIN FAILED bob", "login failed carol", "disk ok"]], expected: 2 },
      { args: [[]], expected: 0 },
      { args: [["login ok", "fail disk"]], expected: 0 },
    ],
    hints: hints(
      "Case should not affect the match.",
      "Lowercase each line and test `'fail' in line and 'login' in line`. One pass is O(n).",
      "count = 0\nfor line in lines:\n    lowered = line.lower()\n    if 'fail' in lowered and 'login' in lowered:\n        count += 1\nreturn count",
      "if \"fail\" in lowered and \"login\" in lowered:\n    count += 1"
    ),
    solution: `def failed_login_count(lines):
    count = 0
    for line in lines:
        lowered = line.lower()
        if "fail" in lowered and "login" in lowered:
            count = count + 1
    return count`,
    visual: { engine: "array", primary: "lines", initial: ["login ok", "login fail", "fail disk"], ghostLabel: "Require both signals" },
  },
  {
    id: "cy-valid-username",
    topicId: "cyber-secure-coding",
    title: "Valid Username",
    difficulty: "medium",
    estimatedMinutes: 16,
    tags: ["validation", "strings", "secure-coding"],
    prompt: [
      "A valid username is 3 to 16 characters long, starts with a letter, and contains only letters, digits or underscores after that.",
      "Return true when the name satisfies every rule, false otherwise.",
    ],
    constraints: ["0 ≤ name.length ≤ 10,000"],
    functionName: "is_valid_username",
    starter: makeStarter("is_valid_username", ["name"], ["# Length, first character, then the rest."]),
    tests: [
      { args: ["ada_99"], expected: true },
      { args: ["9ada"], expected: false },
      { args: ["ab"], expected: false },
      { args: ["grace_hopper"], expected: true },
      { args: ["ada-lovelace"], expected: false },
    ],
    hints: hints(
      "There are three separate rules: length, first character and remaining characters.",
      "Check length and the first character, then loop over `name[1:]`.",
      "if len(name) < 3 or len(name) > 16: return False\nif not name[0].isalpha(): return False\nfor ch in name[1:]:\n    if not (ch.isalnum() or ch == '_'):\n        return False\nreturn True",
      "if not (ch.isalnum() or ch == \"_\"):\n    return False"
    ),
    solution: `def is_valid_username(name):
    if len(name) < 3 or len(name) > 16:
        return False
    if not name[0].isalpha():
        return False
    for ch in name[1:]:
        if not (ch.isalnum() or ch == "_"):
            return False
    return True`,
    visual: { engine: "flow", primary: "name", ghostLabel: "Fail closed on the first bad character" },
  },
  {
    id: "cy-triage-events",
    topicId: "cyber-capstone",
    title: "Capstone: Triage Events",
    difficulty: "medium",
    estimatedMinutes: 26,
    tags: ["logs", "dict", "parsing", "project"],
    prompt: [
      "Given event strings in the form <code>severity: message</code>, return a dictionary counting events by severity.",
      "Trim and lowercase the severity. Ignore events without a colon or without a non-empty severity.",
    ],
    constraints: ["0 ≤ events.length ≤ 100,000", "Messages may contain additional colons"],
    functionName: "triage",
    starter: makeStarter("triage", ["events"], ["# Partition once, skip malformed records, count."]),
    tests: [
      { args: [["critical: disk full", "high: login burst", "critical: firewall", "broken"]], expected: { critical: 2, high: 1 } },
      { args: [[]], expected: {} },
      { args: [["low: scan", " LOW : patch", " : empty", "no colon"]], expected: { low: 2 } },
    ],
    hints: hints(
      "The first colon separates severity from the message. The message may contain more colons.",
      "Use partition. If the separator is empty or the trimmed severity is empty, skip the event.",
      "severity, sep, message = event.partition(':')\nkey = severity.strip().lower()\nif not sep or not key: continue\ncounts[key] = counts.get(key, 0) + 1",
      "counts[key] = counts.get(key, 0) + 1"
    ),
    solution: `def triage(events):
    counts = {}
    for event in events:
        severity, sep, message = event.partition(":")
        key = severity.strip().lower()
        if not sep or not key:
            continue
        counts[key] = counts.get(key, 0) + 1
    return counts`,
    visual: { engine: "hash", primary: "counts", ghostLabel: "Increment one severity bucket" },
  },
];

export const CYBERSECURITY_TRACK = prepareTrack({
  id: CYBERSECURITY_TRACK_ID,
  title: "Defensive Cybersecurity",
  tagline: "Protect systems with clear rules, logs and least privilege.",
  color: "#B56576",
  icon: "shield",
  language: "Python",
  runtime: "interpreter",
  levels,
  topics,
  problems,
  freeLevels: 2,
  githubRepoName: "exiomate-cybersecurity",
  placementQuestions: [
    {
      question: "What does the 'C' in the CIA triad stand for?",
      options: ["Coding", "Confidentiality", "Cryptography", "Compliance"],
      answer: 1,
    },
    {
      question: "A password should be stored as…",
      options: ["Plain text", "A reversible cipher", "A one-way hash", "A browser cookie"],
      answer: 2,
    },
    {
      question: "Which address is private?",
      options: ["8.8.8.8", "10.1.2.3", "93.184.216.34", "1.1.1.1"],
      answer: 1,
    },
    {
      question: "The safest input rule is usually…",
      options: ["A deny-list of bad words", "An allow-list of expected characters", "No validation", "Client-side only"],
      answer: 1,
    },
    {
      question: "Logs should contain…",
      options: ["Plaintext passwords", "Redacted secrets", "Session tokens", "Credit card numbers"],
      answer: 1,
    },
  ],
});
