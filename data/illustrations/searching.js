export default {
  template: "row-of-lockers",
  panels: [
    {
      labels: ["0", "1", "2", "3", "4", "5", "6"],
      values: ["3", "7", "11", "18", "24", "31", "42"],
      highlight: "18",
      caption: "Searching is opening lockers in a planned order until the target appears.",
    },
    {
      labels: ["0", "1", "2", "3", "4", "5", "6"],
      values: ["3", "7", "11", "18", "24", "31", "42"],
      highlight: "31",
      caption: "A good search skips whole rows instead of checking every locker one by one.",
    },
  ],
};
