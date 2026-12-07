export default {
  template: "container",
  panels: [
    {
      labels: ["name?"],
      values: [],
      caption: "First there is an empty box, waiting for a name and a value.",
    },
    {
      labels: ["age"],
      values: ["25"],
      highlight: "25",
      caption: "A variable is just a labelled box that holds a value.",
    },
    {
      labels: ["age"],
      values: ["26"],
      highlight: "26",
      caption: "Reassigning changes what sits in the box; the name stays put.",
    },
  ],
};
