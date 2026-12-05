import type { Reaction } from "../../../shared/protocol.ts";

export type Option = { text: string; points: number };
// timer: undefined follows the quiz default, null is "no timer", a number is its own length in seconds.
// standingsAfter: a checkpoint (full-screen standings) after this question.
// image: an upload (src, plus small: its copy of at most 1920px) or an http(s) link (src only).
export type Image = { src: string; small?: string };
export type Question = { text: string; options: Option[]; timer?: number | null; standingsAfter?: boolean; reveal?: "avatars" | "bars"; image?: Image };
export type Settings = { timer: number | null; closeOnTimeout: boolean; closeOnAllAnswered: boolean; hideStandings: boolean; reactions: Reaction[] };
export type Quiz = { title: string; settings: Settings; questions: Question[] };
