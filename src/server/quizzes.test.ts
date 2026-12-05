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
