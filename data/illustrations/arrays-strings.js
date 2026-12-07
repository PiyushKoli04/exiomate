export default {
  template: "row-of-lockers",
  panels: [
    {
      labels: ["0", "1", "2", "3", "4"],
      values: ["A", "B", "C", "D", "E"],
      highlight: "C",
      caption: "An array is a row of numbered lockers; the index tells you which door to open.",
    },
    {
      labels: ["0", "1", "2", "3", "4"],
      values: ["A", "B", "C", "D", "E"],
      highlight: "3",
      caption: "Reading index 3 opens the fourth locker, because counting starts at zero.",
    },
  ],
};
