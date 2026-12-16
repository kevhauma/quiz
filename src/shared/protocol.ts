// The WebSocket protocol between the server and the three kinds of screen (display, remote, player), and the quiz
// shape the server and the editor share.
// No zod here: the client bundles this file. The server validates ClientMessage in socket.ts.

// picture: a picture question's fullscreen picture step, before its answers open.
// vote: a free question's answers, closed and shown for everyone to vote on while the quizmaster picks the winners.
export type Phase = "lobby" | "picture" | "question" | "vote" | "reveal" | "standings" | "podium";
// solo: one player alone, whose one screen is display, player and remote (a quick quiz only).
export type Mode = "pc" | "phone" | "solo";

// The fixed countdown after the last player answers (PLAN § Timer).
export const CLOSING_MS = 3000;

// The reactions players can send: up to MAX_REACTIONS emojis per quiz, picked by the quizmaster.
// The server only relays emojis the quiz offers, so the emoji is the whole payload.
export type Reaction = string;
export const MAX_REACTIONS = 5;
// UTF-16 units; the longest emoji (a ZWJ sequence with skin tones) is 15.
export const MAX_REACTION_LENGTH = 16;
const DEFAULT_REACTIONS: Reaction[] = ["👏", "😂", "🔥", "❤️", "👎"];

export type Option = { text: string; points: number };
// timer: undefined follows the quiz setting, null is "no timer", a number overrides the length in seconds.
// standingsAfter: a checkpoint, full-screen standings between this question's reveal and the next question.
// reveal: "bars" shows only counts per option at the reveal, never who picked what.
// shuffle: the options are shown in a new random order each game.
// image: an uploaded picture (src, plus a copy of at most 1920px as small) or an http(s) link (src only).
export type Image = { src: string; small?: string };
type QuestionBase = { text: string; timer?: number | null; standingsAfter?: boolean; image?: Image };
export type ChoiceQuestion = QuestionBase & { type?: "choice"; options: Option[]; reveal?: "avatars" | "bars"; shuffle?: boolean };
// A free answer: players type their own answer, everyone votes, the quizmaster places the winners.
// prizes: points for 1st, 2nd, 3rd…, so its length is how many can win. penalty: taken off a penalised answer (0: none).
// votes: one per player, or one per prize.
export type FreeQuestion = QuestionBase & { type: "free"; prizes: number[]; penalty: number; votes: 1 | "prizes" };
export type Question = ChoiceQuestion | FreeQuestion;
export const MAX_ANSWER_LENGTH = 80;
export const DEFAULT_FREE = { prizes: [3, 2, 1], penalty: 2, votes: 1 } as const satisfies Pick<FreeQuestion, "prizes" | "penalty" | "votes">;
// A public pool question: a quiz question's content without play settings, and options marked right or partly right
// (no answer is wrong) instead of points. A copy picked into a quiz scores them POOL_POINTS, and 0.
export type PoolAnswer = "right" | "partial";
export type PoolOption = { text: string; answer?: PoolAnswer };
export type PoolQuestion = { text: string; options: PoolOption[]; image?: Image };
export const POOL_POINTS: Record<PoolAnswer, number> = { right: 1000, partial: 500 };
export const MAX_TAGS = 5;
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
  // free: a free question's prizes and penalty (null for choices). Its options are empty until the reveal, which lists
  // its answers there as options, winners first.
  question: { text: string; options: string[]; image: { src: string; small?: string } | null; free: { prizes: number[]; penalty: number } | null } | null;
  // The TV shows the picture full screen (always at the picture step; at the host's toggle during question and reveal).
  fullPicture: boolean;
  // Display only, at the reveal: the next question's picture, to preload.
  nextImage: string | null;
  // The open question's timer: its length, and ms left when this view was sent (clocks differ, so no timestamps).
  timer: { seconds: number; endsIn: number } | null;
  // Everyone has answered and "close when everyone has answered" is on: ms until the question closes.
  closingIn: number | null;
  // A free question at the vote: its answers, anonymous, in one shuffled order shared by every screen (the index is the
  // answer's id). A penalised answer stays listed. penalised, votes and place (0 = 1st): the quizmaster only. yours and
  // voted: the player's own.
  answers: { text: string; penalised: boolean; votes: number | null; place: number | null; yours: boolean; voted: boolean }[] | null;
  // pickers: the avatars of the players who picked each option; null when the question reveals as bars (anonymous).
  // A free question's reveal lists its answers as options: pickers is the author's avatar, count its votes.
  reveal: { options: { text: string; points: number; count: number; pickers: string[] | null }[] } | null;
  // At the reveal (unless the quiz hides the leaderboard) and at a checkpoint.
  standings: Standing[] | null;
  podium: Standing[] | null;
  // Players (and the solo screen) only: who you are, what you picked or typed and what it scored. voteCap: how many votes
  // you have at the vote. right: how many questions scored you points.
  you: { id: string | null; pick: number | null; answer: string | null; voteCap: number; gain: number; score: number; right: number; standing: Standing | null } | null;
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
  | { type: "answer"; text: string }
  // Toggles your vote on the answer at this index.
  | { type: "vote"; answer: number }
  // The quizmaster's button at the vote: steps the answer through the free places, the penalty and back. "next" confirms.
  | { type: "judge"; answer: number }
  | { type: "react"; emoji: Reaction }
  | { type: "host"; action: "start" | "close" | "next" | "end" | "playAgain" | "picture" }
  | { type: "mode"; mode: Mode };
