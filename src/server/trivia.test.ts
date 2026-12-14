import { expect, test } from "vitest";
import { toQuestion } from "./trivia.ts";

const encode = (text: string) => Buffer.from(text).toString("base64");
const points = { easy: 500, medium: 750, hard: 1000 };
const trivia = (type: string, correct: string, wrong: string[], difficulty = "hard") => ({
  type: encode(type),
  difficulty: encode(difficulty),
  question: encode("Café?"),
  correct_answer: encode(correct),
  incorrect_answers: wrong.map(encode),
});

test("multiple choice: decoded, the correct answer scores 1000, shuffled by the room", () => {
  const question = toQuestion(trivia("multiple", "Yes", ["No", "Maybe", "Never"]), points);
  expect(question.text).toBe("Café?");
  expect(question.options).toEqual([{ text: "Yes", points: 1000 }, { text: "No", points: 0 }, { text: "Maybe", points: 0 }, { text: "Never", points: 0 }]);
  expect(question.shuffle).toBe(true);
});

test("true/false: two options, True first, not shuffled", () => {
  const question = toQuestion(trivia("boolean", "False", ["True"]), points);
  expect(question.options).toEqual([{ text: "True", points: 0 }, { text: "False", points: 1000 }]);
  expect(question.shuffle).toBe(false);
});

test("a correct answer scores its difficulty's points", () => {
  const scored = (difficulty: string) => toQuestion(trivia("multiple", "Yes", ["No"], difficulty), points).options[0]?.points;
  expect(["easy", "medium", "hard"].map(scored)).toEqual([500, 750, 1000]);
});
