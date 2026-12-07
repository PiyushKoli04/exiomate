export default {
  template: "tray-stack",
  panels: [
    {
      labels: [],
      values: ["fact(3)"],
      caption: "A recursive call starts with one tray on the stack.",
    },
    {
      labels: [],
      values: ["fact(3)", "fact(2)"],
      caption: "The first call pauses while a smaller call stacks on top of it.",
    },
    {
      labels: [],
      values: ["fact(3)", "fact(2)", "fact(1)"],
      caption: "Each call waits for the one above it to finish, then the stack unwinds.",
    },
  ],
};
