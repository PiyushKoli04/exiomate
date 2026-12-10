import { prepareTrack } from "./_build.js";
import {
  PYTHON_LEVELS,
  PYTHON_PROBLEMS,
  PYTHON_STAGES,
  PYTHON_TOPICS,
} from "../syllabus/python.js";

export const PYTHON_TRACK_ID = "python";

export const PYTHON_TRACK = prepareTrack({
  id: PYTHON_TRACK_ID,
  title: "Python Mastery",
  tagline: "20 structured levels across 5 stages — from first variables to OOP and real projects.",
  color: "#3B82A0",
  icon: "code",
  language: "Python",
  runtime: "interpreter",
  stages: PYTHON_STAGES,
  levels: PYTHON_LEVELS,
  topics: PYTHON_TOPICS,
  problems: PYTHON_PROBLEMS,
  freeLevels: 10,
  githubRepoName: "exiomate-python",
  placementQuestions: [
    {
      question: "What does `len([1, 2, 3])` return?",
      options: ["2", "3", "4", "An error"],
      answer: 1,
    },
    {
      question: "Which value is falsy in Python?",
      options: ["1", '"0"', "[]", "[0]"],
      answer: 2,
    },
    {
      question: "What is the result of `7 // 2`?",
      options: ["3.5", "3", "4", "1"],
      answer: 1,
    },
    {
      question: "Which method adds an item to the end of a list?",
      options: ["push", "add", "append", "insert"],
      answer: 2,
    },
    {
      question: "What does a dictionary key need to be?",
      options: ["A list", "Hashable", "A function", "Always a string"],
      answer: 1,
    },
  ],
});
