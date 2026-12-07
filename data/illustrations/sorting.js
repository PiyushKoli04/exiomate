export default {
  template: "row-of-lockers",
  panels: [
    {
      labels: ["0", "1", "2", "3"],
      values: ["42", "7", "18", "3"],
      caption: "Sorting starts with the same values in a messy order.",
    },
    {
      labels: ["0", "1", "2", "3"],
      values: ["3", "7", "18", "42"],
      highlight: "3",
      caption: "The lockers are refilled from small to large; no value is lost.",
    },
  ],
};
