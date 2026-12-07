export default {
  template: "vending-machine",
  panels: [
    {
      labels: ["arguments", "return value", "add"],
      values: ["3 + 4", "7"],
      caption: "A function call is a little machine: drop arguments in, collect the return value that comes out.",
    },
    {
      labels: ["arguments", "return value", "greet"],
      values: ["Ada", "Hi Ada"],
      caption: "Different inputs take the same machine to different outputs.",
    },
  ],
};
