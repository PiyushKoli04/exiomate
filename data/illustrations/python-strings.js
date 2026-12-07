export default {
  template: "row-of-lockers",
  panels: [
    {
      labels: ["0", "1", "2", "3", "4"],
      values: ["A", "d", "a", "!", "?"],
      highlight: "A",
      caption: "A string is a row of character lockers, each with its own index.",
    },
    {
      labels: ["0", "1", "2", "3", "4"],
      values: ["A", "d", "a", "!", "?"],
      highlight: "!",
      caption: "Punctuation and spaces are characters too, so they get lockers as well.",
    },
  ],
};
