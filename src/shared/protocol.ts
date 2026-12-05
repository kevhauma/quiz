// The WebSocket protocol between the server and the three kinds of screen (display, remote, player).
// The client imports types only, so zod stays out of the browser bundle.
import { z } from "zod";

export type Phase = "lobby" | "picture" | "question" | "reveal" | "standings" | "podium" | "ended";
export type Mode = "pc" | "phone";

// The reactions players can send: up to MAX_REACTIONS emojis per quiz, picked by the quizmaster.
// The server only relays emojis the quiz offers, so the emoji is the whole payload.
export type Reaction = string;
export const MAX_REACTIONS = 5;
// UTF-16 units; the longest emoji (a ZWJ sequence with skin tones) is 15.
export const MAX_REACTION_LENGTH = 16;
export const DEFAULT_REACTIONS: Reaction[] = ["👏", "😂", "🔥", "❤️", "👎"];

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
  control: { canStart: boolean } | null;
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

export const ClientMessage = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("hello"),
    role: z.enum(["display", "remote", "player"]),
    token: z.string().max(64).optional(),
    code: z.string().max(6).optional(),
    deviceToken: z.string().max(64).optional(),
  }),
  z.object({ type: z.literal("join"), nickname: z.string().max(60), avatar: z.string().max(100) }),
  z.object({ type: z.literal("pick"), option: z.number().int() }),
  z.object({ type: z.literal("react"), emoji: z.string().max(MAX_REACTION_LENGTH) }),
  z.object({ type: z.literal("host"), action: z.enum(["start", "close", "next", "end", "playAgain", "picture"]) }),
  z.object({ type: z.literal("mode"), mode: z.enum(["pc", "phone"]) }),
]);
export type ClientMessage = z.infer<typeof ClientMessage>;
