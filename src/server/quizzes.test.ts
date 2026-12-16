import { expect, test } from "vitest";
import { QuizInput } from "./quizzes.ts";

const quiz = (settings: object) => ({ title: "Q", settings, questions: [{ text: "?", options: [{ text: "a", points: 1 }, { text: "b", points: 0 }] }] });
const reactions = (r: string[]) => QuizInput.safeParse(quiz({ reactions: r }));

test("reactions default to five emojis", () => {
  expect(QuizInput.parse(quiz({})).settings.reactions).toEqual(["👏", "😂", "🔥", "❤️", "👎"]);
});

test("reactions: any single emoji, empty slots dropped, at most five, no repeats", () => {
  expect(reactions(["🍕", "", " ", "🧑🏻‍❤️‍💋‍🧑🏼", "🏴󠁧󠁢󠁳󠁣󠁴󠁿"]).data?.settings.reactions).toEqual(["🍕", "🧑🏻‍❤️‍💋‍🧑🏼", "🏴󠁧󠁢󠁳󠁣󠁴󠁿"]);
  expect(reactions(["🍕🍕"]).success).toBe(false);
  expect(reactions(["ab"]).success).toBe(false);
  expect(reactions(["e" + "́".repeat(20)]).success).toBe(false);
  expect(reactions(["👏", "👏"]).success).toBe(false);
  expect(reactions(["1", "2", "3", "4", "5", "6"]).success).toBe(false);
});

test("a free question has prizes, a penalty and votes instead of options, and gets field errors", () => {
  const free = { type: "free", text: "?", prizes: [3, 2, 1], penalty: 2, votes: "prizes", options: [{ text: "x", points: 1 }], shuffle: true };
  expect(QuizInput.parse({ title: "Q", questions: [free] }).questions[0]).toEqual({ type: "free", text: "?", prizes: [3, 2, 1], penalty: 2, votes: "prizes" });
  const issues = QuizInput.safeParse({ title: "Q", questions: [{ ...free, prizes: [], penalty: -1, votes: 2 }] }).error?.issues.map((i) => i.path.join("."));
  expect(issues).toEqual(["questions.0.prizes", "questions.0.penalty", "questions.0.votes"]);
  expect(QuizInput.parse(quiz({})).questions[0]).not.toHaveProperty("type");
});
