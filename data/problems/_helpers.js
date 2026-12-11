function snakeToCamel(value) {
  return value.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

function snakeToTitle(value) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function indent(lines, spaces) {
  const pad = " ".repeat(spaces);
  return lines
    .map((line) => (line ? pad + line : line))
    .join("\n");
}

export function makeStarter(name, params, guide = []) {
  const python = [
    `def ${name}(${params.join(", ")}):`,
    indent(["# Write your solution here.", ...guide, "pass"], 4),
  ].join("\n");

  const javaParams = params.map((param) => `Object ${param}`).join(", ");
  const java = [
    "import java.util.*;",
    "",
    "class Solution {",
    `    public Object ${snakeToCamel(name)}(${javaParams}) {`,
    "        // TODO: implement your solution",
    "        return null;",
    "    }",
    "}",
  ].join("\n");

  const c = [
    "#include <stdio.h>",
    "#include <stdlib.h>",
    "",
    `/* TODO: implement ${name}(). */`,
    `int ${name}(${params.map((param) => `int ${param}`).join(", ")}) {`,
    "    return 0;",
    "}",
  ].join("\n");

  return { python, java, c };
}

export function hints(nudge, technique, pseudo, code) {
  return [
    {
      level: 1,
      kind: "nudge",
      title: "A gentle nudge",
      body: nudge,
    },
    {
      level: 2,
      kind: "technique",
      title: "The technique",
      body: technique,
    },
    {
      level: 3,
      kind: "pseudocode",
      title: "Pseudocode",
      body: "Follow these steps without worrying about syntax yet.",
      code: pseudo,
      language: "text",
    },
    {
      level: 4,
      kind: "snippet",
      title: "A concrete snippet",
      body: "Adapt this fragment to your solution — do not paste it blindly.",
      code,
      language: "python",
    },
  ];
}

export function examplesFrom(tests) {
  return tests.slice(0, 3).map((test) => ({
    input: test.args?.length
      ? test.args.map((arg) => JSON.stringify(arg)).join(", ")
      : "(no inputs — just run)",
    output: JSON.stringify(test.expected),
    note: test.note || "",
  }));
}

export function titleCaseDifficulty(difficulty) {
  return difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
}

export { snakeToTitle };
