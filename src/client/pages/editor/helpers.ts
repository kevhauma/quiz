import type { Question } from "../../../shared/protocol.ts";

export const blankQuestion = (): Question => ({ text: "", options: [{ text: "", points: 1000 }, { text: "", points: 0 }] });

// "questions.1.options.0.text" → "Question 2, option 1"
export const describe = (path: string) =>
  path
    .replace(/^questions\.(\d+)/, (_, q) => `Question ${Number(q) + 1}`)
    .replace(/\.options\.(\d+)/, (_, o) => `, option ${Number(o) + 1}`)
    .replace(/\.prizes\.(\d+)$/, (_, p) => `, prize ${Number(p) + 1}`)
    .replace(/\.(prizes|penalty|votes)$/, ", $1")
    .replace(/\.(text|points|options)$/, "")
    .replace(/^settings\.timer$/, "Timer")
    .replace(/^settings\.reactions(\.\d+)?$/, "Reactions")
    .replace(/\.timer$/, ", timer")
    .replace(/\.image\.\w+$/, ", picture")
    .replace(/\.tags(\.\d+)?$/, ", tags")
    .replace(/^title$/, "Title") || "Quiz";

export const move = <T,>(list: T[], from: number, to: number) => {
  if (to < 0 || to >= list.length) return list;
  const copy = [...list];
  copy.splice(to, 0, ...copy.splice(from, 1));
  return copy;
};
