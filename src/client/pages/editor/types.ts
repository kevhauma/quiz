export type Option = { text: string; points: number };
// timer: undefined follows the quiz default, null is "no timer", a number is its own length in seconds.
// standingsAfter: a checkpoint (full-screen standings) after this question.
export type Question = { text: string; options: Option[]; timer?: number | null; standingsAfter?: boolean; reveal?: "avatars" | "bars" };
export type Settings = { timer: number | null; closeOnTimeout: boolean; closeOnAllAnswered: boolean; hideStandings: boolean };
export type Quiz = { title: string; settings: Settings; questions: Question[] };
