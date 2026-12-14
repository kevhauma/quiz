// The WebSocket protocol between the server and the three kinds of screen (display, remote, player), and the quiz
// shape the server and the editor share.
// No zod here: the client bundles this file. The server validates ClientMessage in socket.ts.

// picture: a picture question's fullscreen picture step, before its answers open.
export type Phase = "lobby" | "picture" | "question" | "reveal" | "standings" | "podium";
export type Mode = "pc" | "phone";

// The fixed countdown after the last player answers (PLAN § Timer).
export const CLOSING_MS = 3000;

// The reactions players can send: up to MAX_REACTIONS emojis per quiz, picked by the quizmaster.
// The server only relays emojis the quiz offers, so the emoji is the whole payload.
export type Reaction = string;
export const MAX_REACTIONS = 5;
// UTF-16 units; the longest emoji (a ZWJ sequence with skin tones) is 15.
export const MAX_REACTION_LENGTH = 16;
export const DEFAULT_REACTIONS: Reaction[] = ["👏", "😂", "🔥", "❤️", "👎"];

export type Option = { text: string; points: number };
// timer: undefined follows the quiz setting, null is "no timer", a number overrides the length in seconds.
// standingsAfter: a checkpoint, full-screen standings between this question's reveal and the next question.
// reveal: "bars" shows only counts per option at the reveal, never who picked what.
// shuffle: the options are shown in a new random order each game.
// image: an uploaded picture (src, plus a copy of at most 1920px as small) or an http(s) link (src only).
export type Image = { src: string; small?: string };
export type Question = { text: string; options: Option[]; timer?: number | null; standingsAfter?: boolean; reveal?: "avatars" | "bars"; shuffle?: boolean; image?: Image };
// A public pool question: a quiz question's content without play settings, and options marked right or partly right
// (no answer is wrong) instead of points. A copy picked into a quiz scores them POOL_POINTS, and 0.
export type PoolAnswer = "right" | "partial";
export type PoolOption = { text: string; answer?: PoolAnswer };
export type PoolQuestion = { text: string; options: PoolOption[]; image?: Image };
export const POOL_POINTS: Record<PoolAnswer, number> = { right: 1000, partial: 500 };
export type Settings = { timer: number | null; closeOnTimeout: boolean; closeOnAllAnswered: boolean; hideStandings: boolean; reactions: Reaction[] };
export type Quiz = { title: string; settings: Settings; questions: Question[] };

export const DEFAULT_SETTINGS: Settings = { timer: null, closeOnTimeout: true, closeOnAllAnswered: false, hideStandings: false, reactions: DEFAULT_REACTIONS };

// gain and prevRank count from the last standings shown.
export type Standing = { id: string; nickname: string; avatar: string; score: number; gain: number; rank: number; prevRank: number };

// One shape for every audience; fields an audience must not see are null for it.
export type View = {
  code: string;
  title: string;
  phase: Phase;
  mode: Mode;
  index: number;
  total: number;
  joinUrl: string;
  avatars: string[];
  players: { id: string; nickname: string; avatar: string; answered: boolean; connected: boolean }[];
  // image: src is the original; small (uploads only) is a copy of at most 1920px for phones.
  question: { text: string; options: string[]; image: { src: string; small?: string } | null } | null;
  // The TV shows the picture full screen (always at the picture step; at the host's toggle during question and reveal).
  fullPicture: boolean;
  // Display only, at the reveal: the next question's picture, to preload.
  nextImage: string | null;
  // The open question's timer: its length, and ms left when this view was sent (clocks differ, so no timestamps).
  timer: { seconds: number; endsIn: number } | null;
  // Everyone has answered and "close when everyone has answered" is on: ms until the question closes.
  closingIn: number | null;
  // pickers: the avatars of the players who picked each option; null when the question reveals as bars (anonymous).
  reveal: { options: { text: string; points: number; count: number; pickers: string[] | null }[] } | null;
  // At the reveal (unless the quiz hides the leaderboard) and at a checkpoint.
  standings: Standing[] | null;
  podium: Standing[] | null;
  // Players only: who you are, what you picked and what it scored.
  you: { id: string | null; pick: number | null; gain: number; score: number; standing: Standing | null } | null;
  // Screens allowed to run the game (the remote, or the display in PC control).
  // canPlayAgain: false for a quick quiz, which ends at the podium.
  control: { canStart: boolean; canPlayAgain: boolean } | null;
  // Display in phone control, until a remote connects: the link for the quizmaster's phone.
  remoteUrl: string | null;
  // The reactions this quiz lets players send.
  reactions: Reaction[];
};

export type ServerMessage =
  | { type: "view"; view: View }
  | { type: "joined"; deviceToken: string }
  | { type: "reaction"; emoji: Reaction }
  | { type: "error"; message: string }
  // The room is gone. nextCode: the host started a new game with the same quiz; redirect: where this screen continues.
  | { type: "gone"; reason: string; nextCode?: string; redirect?: string };

export type ClientMessage =
  | { type: "hello"; role: "display" | "remote" | "player"; token?: string; code?: string; deviceToken?: string }
  | { type: "join"; nickname: string; avatar: string }
  | { type: "pick"; option: number }
  | { type: "react"; emoji: Reaction }
  | { type: "host"; action: "start" | "close" | "next" | "end" | "playAgain" | "picture" }
  | { type: "mode"; mode: Mode };
