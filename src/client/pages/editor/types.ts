export type Option = { text: string; points: number };
export type Question = { text: string; options: Option[] };
export type Quiz = { title: string; questions: Question[] };
