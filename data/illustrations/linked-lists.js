export default {
  template: "address-arrow",
  panels: [
    {
      labels: ["head", "node", "next"],
      values: ["0x1A", "Ada"],
      highlight: "Ada",
      caption: "A pointer is a small signpost that says where the real value lives.",
    },
    {
      labels: ["head", "node", "next"],
      values: ["0x2B", "Bo"],
      highlight: "Bo",
      caption: "Move the pointer and the same name can lead to a different node.",
    },
    {
      labels: ["ptr", "value", "follow"],
      values: ["0x2B", "Bo"],
      highlight: "Bo",
      caption: "Following the arrow is a dereference: you read the value on the other side.",
    },
  ],
};
