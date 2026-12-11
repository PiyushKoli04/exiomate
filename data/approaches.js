export const APPROACHES = {
  "py-intro-welcome": {
    headline: "Your first line of Python: Hello, World!",
    question: 'Write 1 line of Python that prints "Hello, World!" on the screen.',
    sampleIn: "(no input needed)",
    sampleOut: "Hello, World!",
    analogy: "Think of print(...) as a megaphone — Python reads the words inside quotes and prints them onto the screen.",
    voiceIntro: "Welcome to your first Python program! Wrap your words in quotes inside print to display them on screen.",
    steps: [
      { kicker: "1 · What to do", text: "We want the exact words Hello, World! to appear on the output screen.", voice: "First, look at the goal: show Hello World on the output screen." },
      { kicker: "2 · Wrap words in quotes", text: 'Always wrap plain text inside double quotes like "Hello, World!" so Python keeps it as text.', voice: "Next, put double quotes around Hello World so Python knows it is plain text." },
      { kicker: "3 · Complete 1-line code", text: 'Type print("Hello, World!") and run it — no def, no return needed!', voice: "Just run print Hello World and it prints immediately." },
    ],
    codeLines: [
      { text: 'print("Hello, World!")', at: 0.15, note: 'Prints Hello, World! directly onto the screen.', vars: { screen: "Hello, World!" } },
    ],
    visual: {
      type: "story-screen",
      lines: [
        { code: 'print("Hello, World!")', out: "Hello, World!" },
      ],
      code: 'print("Hello, World!")',
    },
  },
  "py-intro-two-lines": {
    headline: "How Python prints one line below another",
    question: 'Write two print() lines so Python displays Line 1 first and Line 2 right below it.',
    sampleIn: "(no input)",
    sampleOut: "Line 1  ->  Line 2",
    analogy: "Python runs lines from top to bottom. Every print() shows its text and automatically moves the cursor down to start a new line.",
    voiceIntro: "Python runs line 1 first, then drops down to the next line for line 2. Watch each print statement land on its own row!",
    steps: [
      { kicker: "1 · Print first row", text: 'Write print("Line 1") on line 1 — Python shows Line 1 and moves the cursor down.', voice: "First, write print Line 1 on line one. Python automatically drops the cursor down afterward." },
      { kicker: "2 · Print second row", text: 'Write print("Line 2") directly below — it prints cleanly on the next row.', voice: "On line two, write print Line 2. Because line one finished cleanly, Line 2 appears right underneath." },
      { kicker: "3 · Real screen result", text: "Each print() ends with a line break, so you get Line 1 above Line 2!", voice: "Together you get Line 1 cleanly on row one and Line 2 cleanly on row two." },
    ],
    codeLines: [
      { text: 'print("Line 1")', at: 0.2, note: "Line 1 prints Line 1 and steps cursor to the next row.", vars: { line: "1", screen: "Line 1" } },
      { text: 'print("Line 2")', at: 0.56, note: "Line 2 prints Line 2 right below Line 1.", vars: { line: "2", row_1: "Line 1", row_2: "Line 2" } },
    ],
    visual: {
      type: "story-screen",
      lines: [
        { code: 'print("Line 1")', out: "Line 1" },
        { code: 'print("Line 2")', out: "Line 2" },
      ],
      code: 'print("Line 1")  |  print("Line 2")',
    },
  },
  "py-intro-comment-print": {
    headline: "How # comments are skipped cleanly",
    question: 'Write a # comment on line 1, then print "Python is fun!" on line 2.',
    sampleIn: "# comment + print",
    sampleOut: "Python is fun!",
    analogy: "Anything after # is a sticky note for humans — Python skips right over line 1 and runs only print() on line 2.",
    voiceIntro: "Watch Python read line by line: line 1 starts with a hash note so Python hops straight over it to line 2!",
    steps: [
      { kicker: "1 · Sticky note for humans", text: "Start line 1 with # Greeting message. Python skips the whole comment line.", voice: "Put a hash sign at the start of line one so humans can read your note while Python skips it." },
      { kicker: "2 · Run line 2", text: 'On line 2 write print("Python is fun!") to display your message.', voice: "Next, on line two, print Python is fun on the screen." },
      { kicker: "3 · Clean screen output", text: "Only Python is fun! prints — comments never show up on screen.", voice: "Only line two appears on screen while your comment stays neatly in code." },
    ],
    codeLines: [
      { text: "# Greeting message", at: 0.16, note: "Human note — Python skips lines starting with #." },
      { text: 'print("Python is fun!")', at: 0.54, note: "Python runs line 2 and shows the text.", vars: { screen: "Python is fun!" } },
    ],
    visual: {
      type: "story-screen",
      lines: [
        { code: "# Greeting message", skipped: true },
        { code: 'print("Python is fun!")', out: "Python is fun!" },
      ],
      code: '# note (skip) -> print("Python is fun!")',
    },
  },
  "py-intro-step-total": {
    headline: "How indentation controls an if step",
    question: "Double score into total; if apply_bonus is True add 5, then return total.",
    sampleIn: "score=10, bonus=True",
    sampleOut: "25",
    analogy: "Think of indented lines under if as standing inside a fenced room — Python only steps inside when the door test is True.",
    voiceIntro: "Double the score first, then check whether the bonus door is open before adding five.",
    steps: [
      { kicker: "1 · Multiply score first", text: "Compute total = score * 2 and store 20 inside total.", voice: "First calculate total as score times two." },
      { kicker: "2 · Indented bonus check", text: "Inside if apply_bonus: indent 4 spaces and add 5 to total.", voice: "Next, check if apply bonus is true. Notice total plus five is indented four spaces." },
      { kicker: "3 · Always return total", text: "Step back out (aligned with total =) and return total.", voice: "Finally, unindent and return total cleanly." },
    ],
    codeLines: [
      { text: "def step_total(score, apply_bonus):", at: 0.08, note: "Receive score (10) and apply_bonus (True).", vars: { score: 10, apply_bonus: "True" } },
      { text: "    total = score * 2", at: 0.30, note: "Multiply 10 * 2 -> store 20 inside total.", vars: { score: 10, total: 20 } },
      { text: "    if apply_bonus:", at: 0.52, note: "apply_bonus is True, so step into the indented block.", vars: { total: 20, apply_bonus: "True" } },
      { text: "        total = total + 5", at: 0.72, note: "Add 5 bonus points: total becomes 25.", vars: { total: 25 } },
      { text: "    return total", at: 0.88, note: "Send finished answer 25 back cleanly.", vars: { return: 25 } },
    ],
    visual: {
      type: "story-carton",
      varName: "total",
      firstValue: "20",
      deltaLabel: "+ 5 (if True)",
      secondValue: "25",
      code: "total = 20 -> if True: +5 -> 25",
    },
  },
  "py-double-score": {
    headline: "How to approach Double the Score",
    question: "Save points * 2 inside a variable named doubled and return it.",
    sampleIn: "points = 10",
    sampleOut: "20",
    analogy: "Put points * 2 into a labelled variable carton and return what sits inside.",
    voiceIntro: "Before touching loops or conditions, practice putting a calculated value inside one labelled carton.",
    steps: [
      { kicker: "1 · Multiply input", text: "Calculate points * 2 using your parameter name directly.", voice: "First, multiply points by two right on the right side of equals." },
      { kicker: "2 · Name your carton", text: "Store the product cleanly inside doubled = points * 2.", voice: "Next, store that value inside a clear variable called doubled." },
      { kicker: "3 · Return value", text: "Hand doubled back cleanly at the end of the function.", voice: "Finally, return doubled so your function sends back the result." },
    ],
    codeLines: [
      { text: "def double_score(points):", at: 0.12, note: "Start the function with input points = 10.", vars: { points: 10 } },
      { text: "    doubled = points * 2", at: 0.45, note: "Multiply 10 * 2 and store 20 in doubled.", vars: { points: 10, doubled: 20 } },
      { text: "    return doubled", at: 0.80, note: "Hand back 20 as the final answer.", vars: { return: 20 } },
    ],
    visual: {
      type: "story-machine",
      fnName: "double_score",
      inputVal: "10",
      ruleText: "× 2",
      outputVal: "20",
      code: "doubled = points * 2",
    },
  },
  "py-add-bonus": {
    headline: "How to approach Add Welcome Bonus",
    analogy: "Think of taking an old score out of the total carton, adding 10, and putting the larger total back in.",
    voiceIntro: "Practice updating the exact same variable box with a bonus.",
    steps: [
      { kicker: "1 · Start total", text: "Add base + bonus first into total = base + bonus.", voice: "First, combine base plus bonus into a carton named total." },
      { kicker: "2 · Update carton", text: "Add the 10-point gift back into the same carton: total = total + 10.", voice: "Next, read total, add ten, and store the new sum right back into total." },
      { kicker: "3 · Return result", text: "Return the updated total.", voice: "Finally, return total cleanly." },
    ],
    visual: {
      type: "story-carton",
      varName: "total",
      firstValue: "65",
      deltaLabel: "+ 10",
      secondValue: "75",
      code: "total = total + 10",
    },
  },
  "py-minutes-to-seconds": {
    headline: "How to approach Convert Minutes to Seconds",
    analogy: "Each minute box holds 60 seconds — multiply first, then add leftover extra_seconds.",
    voiceIntro: "Turn minutes into seconds cleanly before combining both counts.",
    steps: [
      { kicker: "1 · Convert minutes", text: "Multiply minutes * 60 to turn whole minutes into seconds.", voice: "First, multiply minutes by sixty since every minute has sixty seconds." },
      { kicker: "2 · Add remainder", text: "Add extra_seconds onto that result.", voice: "Next, add extra seconds onto that product." },
      { kicker: "3 · Return total", text: "Store in seconds and return seconds.", voice: "Finally, return the combined seconds integer." },
    ],
    visual: {
      type: "story-machine",
      fnName: "to_seconds",
      inputVal: "2m, 15s",
      ruleText: "× 60 + s",
      outputVal: "135",
      code: "seconds = minutes * 60 + extra_seconds",
    },
  },
  "py-can-enter": {
    headline: "How to approach Check Entry Age",
    analogy: "One security doorway asking a single question: is age at least 18?",
    voiceIntro: "Start conditions with one crisp doorway: if the check passes open one door, otherwise return the fallback.",
    steps: [
      { kicker: "1 · Write the check", text: "Ask `if age >= 18:` to allow 18 and anyone older.", voice: "First, write if age at least eighteen, using greater than or equal to." },
      { kicker: "2 · True door", text: 'Indent 4 spaces and return "Allow" immediately.', voice: "Inside the indented block, return the word Allow immediately." },
      { kicker: "3 · Default fallback", text: 'Return "Wait" when the check did not pass.', voice: "Finally, if execution continues below, return Wait as the default." },
    ],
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
  "py-sum-all": {
    headline: "How to approach Sum All Scores",
    analogy: "Every crate on the conveyor belt drops straight into one basket starting at 0.",
    voiceIntro: "Practice a pure loop and running total first without any filtering.",
    steps: [
      { kicker: "1 · Prepare total", text: "Set total = 0 once before the conveyor belt starts.", voice: "First, initialize a total carton at zero outside your loop." },
      { kicker: "2 · Visit every crate", text: "Loop through each item with `for value in nums:`.", voice: "Next, walk through every item one at a time in a for loop." },
      { kicker: "3 · Add & finish", text: "Add every value onto total, then return total after the loop ends.", voice: "Add each value to total, and only return total once the entire loop finishes." },
    ],
    visual: {
      type: "story-conveyor",
      items: [2, 4, 3],
      keepAll: true,
      rule: "add all",
      basketLabel: "total",
      code: "for x in nums: total += x",
    },
  },
  "py-sum-positive": {
    headline: "How to approach Sum the Positive Numbers",
    analogy: "Picture crates [1, -2, 3] sliding down a conveyor belt toward one empty tally basket.",
    voiceIntro: "Before coding, picture numbers sliding down a conveyor belt toward an empty tally basket.",
    steps: [
      { kicker: "1 · Track state", text: "Start one empty tally carton (total = 0) before the belt moves.", voice: "First, start one empty total carton at zero before checking any numbers." },
      { kicker: "2 · Visit each item", text: "Look at each incoming crate one at a time in a loop.", voice: "Next, walk through each incoming number one by one in a loop." },
      { kicker: "3 · Filter rule", text: "Only drop positive numbers (> 0) into the carton; ignore 0 and negatives.", voice: "Finally, add a number to total only if it is greater than zero, skipping anything else." },
    ],
    visual: {
      type: "story-conveyor",
      items: [1, -2, 3],
      rule: "> 0?",
      basketLabel: "total",
      code: "Think: total = 0 -> keep positives -> return total",
    },
  },
  "py-fizz-value": {
    headline: "How to approach FizzBuzz Value",
    analogy: "Numbers arrive at sorting gates — test the rarest rule (both 3 and 5 -> 15) BEFORE checking 3 or 5 alone.",
    voiceIntro: "Think of numbers arriving at sorting gates. Put your strictest check at the very top.",
    steps: [
      { kicker: "1 · Strictest first", text: "Numbers divisible by both 3 and 5 match n % 15 == 0 — check that top gate first.", voice: "First, check whether n divides evenly by fifteen, because it matches both three and five." },
      { kicker: "2 · Fall through cleanly", text: "If not 15, test 3 next, then test 5, returning immediately on match.", voice: "If not, check three next for Fizz, then five for Buzz, returning right away on a match." },
      { kicker: "3 · Default fallback", text: "If none matched, hand back str(n) as text.", voice: "Finally, if no gate opens, hand back n converted to text." },
    ],
    visual: {
      type: "story-gate",
      subject: "15",
      rule: "n % 15 == 0?",
      yesLabel: "FizzBuzz",
      noLabel: "Check 3 / 5",
      passes: true,
      code: "Check 15 -> 3 -> 5 -> str(n)",
    },
  },
  "py-tidy-name": {
    headline: "How to approach Tidy Up a Name",
    analogy: "Take one messy slip, sweep off outer spaces first, then smooth every letter down to lowercase.",
    voiceIntro: "Practice calling built-in text polish tools directly on one string variable.",
    steps: [
      { kicker: "1 · Trim spaces", text: "Call raw_name.strip() to peel whitespace off both edges.", voice: "First, call strip on raw name to clear outer spaces off the front and back." },
      { kicker: "2 · Lowercase letters", text: "Call .lower() on the trimmed text so capitals normalize cleanly.", voice: "Next, call lower so uppercase letters convert cleanly to lowercase." },
      { kicker: "3 · Return clean text", text: "Remember to store or return the new cleaned string.", voice: "Finally, return that cleaned text variable." },
    ],
    visual: {
      type: "story-lockers",
      mode: "clean",
      raw: "  Ada  ",
      code: "clean = raw_name.strip().lower()",
    },
  },
  "py-count-vowels": {
    headline: "How to approach Count the Vowels",
    analogy: "Normalize the whole word to lowercase once, then walk past each letter tile keeping a vowel count.",
    voiceIntro: "Clean the input once before you start counting letters.",
    steps: [
      { kicker: "1 · Clean input once", text: "Lowercase the whole string up front so 'A' and 'a' look identical.", voice: "First, convert the whole string to lowercase once so uppercase letters match automatically." },
      { kicker: "2 · Counter carton", text: "Start a count carton at 0 before scanning any letters.", voice: "Next, start a count carton at zero before looking at any characters." },
      { kicker: "3 · Check & tally", text: "Walk each letter: if it belongs to 'aeiou', add 1 to count.", voice: "Then step past every letter and add one whenever it appears in a e i o u." },
    ],
    visual: {
      type: "story-lockers",
      mode: "clean",
      raw: "HeLLo",
      code: "count = 0 -> clean lowercase -> count vowels",
    },
  },
  "py-is-palindrome": {
    headline: "How to approach Palindrome Check",
    analogy: "Brush off spaces and punctuation first, then touch both outer tiles moving inward.",
    voiceIntro: "Sweep away non-letters first, then compare both ends moving inward toward the center.",
    steps: [
      { kicker: "1 · Strip noise", text: "Build a clean lowercase string keeping only letters and numbers.", voice: "First, build a clean lowercase string containing only letters and digits." },
      { kicker: "2 · Two end markers", text: "Place left = 0 at the start and right = len(clean) - 1 at the end.", voice: "Next, place one pointer at the front and another at the very back." },
      { kicker: "3 · Meet in middle", text: "Whenever edges mismatch, return False immediately; if they meet, True.", voice: "Step both inward comparing pairs. Return False on the first mismatch, or True once they meet." },
    ],
    visual: {
      type: "story-lockers",
      mode: "palindrome",
      raw: "racecar",
      code: "left -> inward <- right",
    },
  },
  "py-safe-lookup": {
    headline: "How to approach Read a Dictionary Safely",
    analogy: "Check the named drawer for player name — if that drawer isn't in the cabinet yet, hand back 0 cleanly.",
    voiceIntro: "Practice reading a single dictionary key safely using a default fallback before counting in loops.",
    steps: [
      { kicker: "1 · Identify dictionary", text: "Use the scores dictionary mapping player names to points.", voice: "First, read from your scores dictionary holding player drawers." },
      { kicker: "2 · Use .get() safely", text: "Call scores.get(name, 0) instead of scores[name].", voice: "Next, use scores dot get with name and default value zero so missing keys never error." },
      { kicker: "3 · Return result", text: "Hand back the retrieved number directly.", voice: "Finally, return that lookup score cleanly." },
    ],
    visual: {
      type: "story-drawers",
      mode: "dict",
      words: ["Ada", "Ada", "Grace"],
      code: "return scores.get(name, 0)",
    },
  },
  "py-word-frequency": {
    headline: "How to approach Word Frequency",
    analogy: "Put every word ticket straight into its named counter drawer, creating missing drawers from 0.",
    voiceIntro: "Think of a cabinet with labelled drawers where each word tallies into its own drawer.",
    steps: [
      { kicker: "1 · Named cabinet", text: "Start with an empty dictionary counts = {}.", voice: "First, create an empty dictionary to hold your named counter drawers." },
      { kicker: "2 · One word at a time", text: "Loop through each word in the incoming list.", voice: "Next, pick up each word one at a time in a loop." },
      { kicker: "3 · Safe increment", text: "Read current value with .get(word, 0), add 1, and store back.", voice: "Finally, read the current count safely with get defaulting to zero, add one, and store it back." },
    ],
    visual: {
      type: "story-drawers",
      mode: "dict",
      words: ["a", "b", "a"],
      code: "counts[word] = counts.get(word, 0) + 1",
    },
  },
  "py-dedupe": {
    headline: "How to approach Dedupe in Order",
    analogy: "Check a quick seen cabinet for duplicates before hitching a new car onto your ordered result train.",
    voiceIntro: "Keep order in a list while checking duplicates quickly against what you already saw.",
    steps: [
      { kicker: "1 · Two helpers", text: "Keep a seen dict for quick lookup and an out list for order.", voice: "First, keep two helpers: a seen dictionary for lookup, and an output list for order." },
      { kicker: "2 · Check first", text: "Ask: have I seen this number already? If yes, skip it.", voice: "Next, check each value against seen. If it already exists, simply skip it." },
      { kicker: "3 · Record & append", text: "If new, mark seen[val] = True and append val to out.", voice: "If it is new, mark it inside seen and append it to the output train." },
    ],
    visual: {
      type: "story-drawers",
      mode: "list",
      code: "if val not in seen: seen[val] = True; out.append(val)",
    },
  },
  "py-grade-for": {
    headline: "How to approach Grade Bands",
    analogy: "Send score down ordered threshold gates from highest (90) to lowest (70), stopping at the first open door.",
    voiceIntro: "Send scores down sorted threshold gates from top to bottom and return on the first match.",
    steps: [
      { kicker: "1 · Highest threshold first", text: "Test >= 90 first so 95 cannot leak into lower letter grades.", voice: "First, test scores at or above ninety so top marks take the A gate immediately." },
      { kicker: "2 · Early return", text: "Return 'A', 'B', or 'C' immediately without nested else towers.", voice: "Next, test eighty and seventy in descending order, returning right away on match." },
      { kicker: "3 · Final fallback", text: "If score reaches the bottom unscored, return 'F'.", voice: "Finally, anything that passes every gate drops cleanly to F." },
    ],
    visual: {
      type: "story-gate",
      subject: "95",
      rule: "score >= 90?",
      yesLabel: "Grade A",
      noLabel: "Check B / C",
      passes: true,
      code: "90 -> A | 80 -> B | 70 -> C | F",
    },
  },
  "py-apply-discount": {
    headline: "How to approach Apply a Discount",
    analogy: "Find the fraction the buyer actually keeps (100 - percent), then scale price cleanly in one machine step.",
    voiceIntro: "Picture a machine multiplying price by the fraction the buyer still pays.",
    steps: [
      { kicker: "1 · Remaining share", text: "A 10% cut leaves (100 - 10) / 100 = 0.90 of the price.", voice: "First, subtract the discount percent from one hundred and divide by one hundred." },
      { kicker: "2 · Multiply cleanly", text: "Multiply original price by that remaining share.", voice: "Next, multiply the original price by that remaining fraction." },
      { kicker: "3 · Return raw number", text: "Hand back the numeric result without formatting it as text.", voice: "Finally, return that clean numeric value without turning it into text." },
    ],
    visual: {
      type: "story-machine",
      fnName: "discount",
      inputVal: "200, 10%",
      ruleText: "× 0.90",
      outputVal: "180",
      code: "remaining = (100 - percent) / 100",
    },
  },
  "py-squares-of-evens": {
    headline: "How to approach Squares of Evens",
    analogy: "Let incoming numbers roll past an even-only sieve before squaring keepers onto a brand new output tray.",
    voiceIntro: "Build a filtered new tray: first test which values pass, then transform the keepers.",
    steps: [
      { kicker: "1 · Identify source", text: "Walk each value in nums in original order.", voice: "First, read each number straight from nums in its existing order." },
      { kicker: "2 · Filter condition", text: "Keep only items where value % 2 == 0.", voice: "Next, keep only even values where the remainder divided by two is zero." },
      { kicker: "3 · Transform output", text: "Emit value * value into a fresh result list.", voice: "Finally, square every keeper into the brand new result list." },
    ],
    visual: {
      type: "story-filter",
      mode: "comp",
      items: [1, 2, 3, 4],
      code: "[value * value for value in nums if value % 2 == 0]",
    },
  },
  "py-parse-config": {
    headline: "How to approach Parse a Config File",
    analogy: "Treat text like mailroom slips: skip blanks and # notes first, then split valid slips once at the first '='.",
    voiceIntro: "Think of lines like paper slips: skip blank notes and comments before splitting key values.",
    steps: [
      { kicker: "1 · Split into lines", text: "Walk line by line over text.split('\\n').", voice: "First, split the file text on newlines and strip outer whitespace per line." },
      { kicker: "2 · Discard noise early", text: "Continue past empty lines or stripped lines starting with '#'.", voice: "Next, skip blank slips or lines beginning with a hash comment." },
      { kicker: "3 · Tear at '=' safely", text: "Use line.partition('='): if separator exists, store trimmed key -> value.", voice: "Finally, partition at the first equals sign and store clean key-value pairs." },
    ],
    visual: {
      type: "story-filter",
      mode: "parse",
      code: "skip # & blanks -> partition('=') -> strip()",
    },
  },
  "py-sum-digits": {
    headline: "How to approach Sum the Digits",
    analogy: "Open nested parcels: take off the rightmost digit with % 10, pass the smaller parcel n // 10 inward.",
    voiceIntro: "Picture nested cartons: peel off the last digit, then hand the smaller parcel to yourself.",
    steps: [
      { kicker: "1 · Normalize sign", text: "Use abs(n) first so negative numbers work identically.", voice: "First, take the absolute value so negative numbers behave just like positive ones." },
      { kicker: "2 · Base case", text: "If n < 10 (single digit), return n directly without calling again.", voice: "Next, check your stopping rule: any single-digit number simply returns itself." },
      { kicker: "3 · Peel & shrink", text: "Add last digit (n % 10) to sum_digits(n // 10).", voice: "Otherwise peel off n modulo ten and add it to the recursive result of n floor divided by ten." },
    ],
    visual: {
      type: "story-dolls",
      code: "if n < 10: return n | n % 10 + sum_digits(n // 10)",
    },
  },
  "py-build-report": {
    headline: "How to approach Build a Grade Report",
    analogy: "Compute averages while keeping numbers numeric, sort with tie-break, and format display lines last.",
    voiceIntro: "Keep values numeric while sorting so math comparisons work, and format text only at the end.",
    steps: [
      { kicker: "1 · Measure first", text: "Compute each student's average as a numeric (name, avg) tuple.", voice: "First, compute each student's numeric average alongside their name." },
      { kicker: "2 · Deterministic sort", text: "Sort by (-avg, name) so top average wins and names break ties.", voice: "Next, sort by negative average first and student name second to break ties cleanly." },
      { kicker: "3 · Format last", text: "Build formatted 'Name: 92.0' strings after sorting completes.", voice: "Finally, format each sorted tuple into readable text strings as your last step." },
    ],
    visual: {
      type: "story-machine",
      fnName: "build_report",
      inputVal: "Ada:[90,94]",
      ruleText: "avg -> sort",
      outputVal: "Ada: 92.0",
      code: "rows.sort(key=lambda r: (-r[1], r[0]))",
    },
  },
};

const APPROACH_ALIASES = {
  "py-fizzbuzz-single": "py-fizz-value",
  "py-grade-tier": "py-grade-for",
  "py-grade-bands": "py-grade-for",
  "py-word-freq-stats": "py-word-frequency",
  "py-comp-even-squares": "py-squares-of-evens",
  "py-parse-log-lines": "py-parse-config",
  "py-sum-digits-recursive": "py-sum-digits",
  "project-student-grades": "py-build-report",
  "py-access-gate": "py-can-enter",
  "py-clean-title-tag": "py-tidy-name",
};

function inferRuleLabel(problem) {
  const sol = String(problem?.solution || "");
  if (sol.includes("print(") && !problem?.functionName) return 'print("...")';
  if (sol.includes(" // ") && sol.includes(" % ")) return "// and %";
  if (sol.includes(".isdigit()")) return "isdigit -> int";
  if (sol.includes("type(")) return "type(value)";
  if (sol.includes("a, b = b, a")) return "swap a, b";
  if (sol.includes(".get(")) return "dict.get()";
  if (sol.includes(".split(")) return ".split()";
  if (sol.includes(".strip(")) return ".strip()";
  if (sol.includes("set(")) return "set ops";
  if (sol.includes("if ")) return "if -> rule";
  if (sol.includes("for ")) return "for -> repeat";
  const fn = problem?.functionName || "";
  if (fn.includes("double")) return "x * 2";
  if (fn.includes("triple")) return "x * 3";
  return "apply rule";
}

export function getApproach(problemId, problem = null) {
  const key = APPROACH_ALIASES[problemId] || problemId;
  const base = APPROACHES[key] || null;
  if (base) {
    if (!problem) return base;
    const rawPrompt = Array.isArray(problem.prompt) ? problem.prompt[0] : problem.prompt;
    const ex = problem.examples?.[0];
    return {
      ...base,
      question: base.question || rawPrompt || problem.title,
      sampleIn: base.sampleIn ?? ex?.input ?? "",
      sampleOut: base.sampleOut ?? ex?.output ?? "",
    };
  }
  if (!problem) return null;
  const isScript = !problem.functionName || problem.compareMode === "stdout";
  const fnName = problem.functionName || "print";
  const hints = Array.isArray(problem.hints) ? problem.hints : [];
  const rawPrompt = Array.isArray(problem.prompt) ? problem.prompt[0] : problem.prompt;
  const step1Text = rawPrompt || hints[0]?.body || "Read what goes in and what answer should come out.";
  const step2Text = hints[1]?.body || hints[0]?.body || "Use the exact pattern shown on screen.";
  const firstRule = Array.isArray(problem.rules) && problem.rules[0] ? problem.rules[0] : "Check your answer and return or print it clearly.";
  const step3Text = hints[2]?.body && !hints[2].body.includes("without worrying") ? hints[2].body : firstRule;
  const sampleIn = problem.examples?.[0]?.input ? String(problem.examples[0].input).slice(0, 18) : "(run script)";
  const sampleOut = problem.examples?.[0]?.output ? String(problem.examples[0].output).slice(0, 22) : "output";
  const ruleLabel = inferRuleLabel(problem);

  const solLines = String(problem.solution || 'print("Hello, World!")')
    .split("\n")
    .filter((l) => l.trim())
    .slice(0, 3);
  const outLines = String(problem.tests?.[0]?.expected ?? sampleOut).split("\n");
  let outCursor = 0;

  return {
    headline: `How to solve ${problem.title}`,
    question: rawPrompt || problem.title,
    sampleIn,
    sampleOut,
    analogy: hints[0]?.body || rawPrompt || "",
    voiceIntro: `First look at the question and sample output for ${problem.title}. Watch how each line of code solves it step by step.`,
    steps: [
      { kicker: "1 · Question & Input", text: step1Text, voice: step1Text },
      { kicker: "2 · Follow the Idea", text: step2Text, voice: step2Text },
      { kicker: "3 · How the Code Works", text: step3Text, voice: step3Text },
    ],
    visual: isScript
      ? {
          type: "story-screen",
          lines: solLines.map((line) => {
            const trimmed = line.trim();
            const isComment = trimmed.startsWith("#");
            const prints = trimmed.includes("print(");
            const lineOut = isComment ? "" : prints ? outLines[outCursor++] ?? outLines[0] ?? "" : "";
            return { code: trimmed, out: lineOut, skipped: isComment };
          }),
          code: solLines.join(" | "),
        }
      : {
          type: "story-machine",
          fnName,
          inputVal: sampleIn,
          ruleText: ruleLabel,
          outputVal: sampleOut,
          code: `def ${fnName}(...):`,
        },
  };
}

