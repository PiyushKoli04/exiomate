export default {
  template: "tray-stack",
  panels: [
    {
      labels: [],
      values: ["A"],
      caption: "A stack starts with one tray at the bottom.",
    },
    {
      labels: [],
      values: ["A", "B"],
      caption: "Pushing adds a tray on top, never underneath.",
    },
    {
      labels: [],
      values: ["A", "B", "C"],
      caption: "A stack only lets you take the top tray first: last in, first out.",
    },
  ],
};
