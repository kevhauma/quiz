import { expect, test } from "vitest";
import { anchorOf, openIssues } from "./issues.tsx";

test("an issue shows at its field, a question's leftovers at the question, and the rest nowhere", () => {
  const paths = ["title", "settings.reactions.2", "questions.1.options.0.text", "questions.1.options", "questions.0.prizes.3", "questions.2.type", "questions", "settings.closeOnTimeout", ""];
  const anchors = paths.map(anchorOf);
  expect(anchors).toEqual(["title", "settings.reactions", "questions.1.options.0", "questions.1.options", "questions.0.prizes", "questions.2", null, null, null]);
});

test("an issue clears once its field changes, or another question shifts into its place", () => {
  const first = { text: "", options: [{ text: "a", points: 1 }, { text: "", points: 0 }] };
  const second = { text: "Second", options: [{ text: "b", points: 1 }, { text: "c", points: 0 }] };
  const sent = { title: "Quiz", questions: [first, second] };
  const issues = [
    { path: "questions.0.text", message: "Write the question." },
    { path: "questions.0.options.1.text", message: "Write the option." },
    { path: "", message: "Root" },
  ];

  const unchanged = openIssues(issues, sent, structuredClone(sent));
  expect(unchanged).toEqual(issues);

  const optionFixed = { ...sent, questions: [{ ...first, options: [first.options[0], { text: "d", points: 0 }] }, second] };
  const afterFix = openIssues(issues, sent, optionFixed).map((issue) => issue.path);
  expect(afterFix).toEqual(["questions.0.text", ""]);

  const moved = { ...sent, questions: [second, first] };
  const afterMove = openIssues(issues, sent, moved).map((issue) => issue.path);
  expect(afterMove).toEqual([""]);
});
