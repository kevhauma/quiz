// The game itself, with no I/O: every step takes a room and returns the next room or an error.
// The room manager (rooms.ts) holds the live copies and sends the results to the sockets.
import { DEFAULT_REACTIONS, type Reaction } from "../../shared/protocol.ts";

export type Option = { text: string; points: number };
// timer: undefined follows the quiz setting, null is "no timer", a number overrides the length in seconds.
// standingsAfter: a checkpoint, full-screen standings between this question's reveal and the next question.
// reveal: "bars" shows only counts per option at the reveal, never who picked what.
// image: an uploaded picture (src, plus a copy of at most 1920px as small) or an http(s) link (src only).
export type Image = { src: string; small?: string };
export type Question = { text: string; options: Option[]; timer?: number | null; standingsAfter?: boolean; reveal?: "avatars" | "bars"; image?: Image };
export type Settings = { timer: number | null; closeOnTimeout: boolean; closeOnAllAnswered: boolean; hideStandings: boolean; reactions: Reaction[] };
export type Quiz = { title: string; settings: Settings; questions: Question[] };
// picture: a picture question's fullscreen picture step, before its answers open.
export type Phase = "lobby" | "picture" | "question" | "reveal" | "standings" | "podium" | "ended";

export type Player = {
  id: string;
  nickname: string;
  avatar: string;
  score: number;
  pick: number | null;
  // Points from the question just closed.
  gain: number;
  // Score and rank on the last standings shown, so the board's +N and ▲/▼ include moves made while it was hidden.
  baseScore: number;
  baseRank: number;
};

// deadline: when the open question's timer runs out. closingAt: when "everyone has answered" closes it. Both in ms.
export type Room = { quiz: Quiz; phase: Phase; index: number; players: Player[]; deadline: number | null; closingAt: number | null };
export type Result = { ok: true; room: Room } | { ok: false; error: string };

// gain and prevRank: since the last standings shown.
export type Standing = Pick<Player, "id" | "nickname" | "avatar" | "score"> & { gain: number; rank: number; prevRank: number };

export const MAX_PLAYERS = 16;
export const CLOSING_MS = 3000;
export const DEFAULT_SETTINGS: Settings = { timer: null, closeOnTimeout: true, closeOnAllAnswered: false, hideStandings: false, reactions: DEFAULT_REACTIONS };

const ok = (room: Room): Result => ({ ok: true, room });
const fail = (error: string): Result => ({ ok: false, error });
const sameName = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base" }) === 0;

export const createRoom = (quiz: Quiz): Room => ({ quiz, phase: "lobby", index: 0, players: [], deadline: null, closingAt: null });

export const timerSeconds = (quiz: Quiz, index: number): number | null => {
  const timer = quiz.questions[index]?.timer;
  return timer === undefined ? quiz.settings.timer : timer;
};

// Opens question `index`: answers open and its timer starts.
const open = (room: Room, index: number, now: number): Room => {
  const seconds = timerSeconds(room.quiz, index);
  return { ...room, phase: "question", index, deadline: seconds === null ? null : now + seconds * 1000, closingAt: null };
};

// Shows question `index`: its picture step first if it has a picture, otherwise straight to open answers.
const show = (room: Room, index: number, now: number): Room =>
  room.quiz.questions[index]?.image ? { ...room, phase: "picture", index, deadline: null, closingAt: null } : open(room, index, now);

// When the open question closes by itself, if it does: the timer (with "close when time runs out") or the 3 s
// countdown after the last player answered, whichever comes first.
export const autoCloseAt = (room: Room): number | null => {
  if (room.phase !== "question") return null;
  const times = [room.quiz.settings.closeOnTimeout ? room.deadline : null, room.closingAt].filter((t) => t !== null);
  return times.length ? Math.min(...times) : null;
};

export const join = (room: Room, player: { id: string; nickname: string; avatar: string }): Result => {
  const nickname = player.nickname.trim();
  const length = Array.from(nickname).length;
  if (room.phase !== "lobby") return fail("This game has already started.");
  if (room.players.length >= MAX_PLAYERS) return fail("This room is full.");
  if (length < 1 || length > 20) return fail("Pick a nickname of 1 to 20 characters.");
  if (room.players.some((p) => sameName(p.nickname, nickname))) return fail("That nickname is taken.");
  if (room.players.some((p) => p.avatar === player.avatar)) return fail("That avatar is taken.");
  return ok({ ...room, players: [...room.players, { ...player, nickname, score: 0, pick: null, gain: 0, baseScore: 0, baseRank: 1 }] });
};

export const start = (room: Room, now = Date.now()): Result =>
  room.phase !== "lobby"
    ? fail("The game has already started.")
    : room.players.length === 0
      ? fail("Wait for at least one player.")
      : ok(show(room, 0, now));

// The last pick before Close is the answer. The last player to answer starts the closing countdown (once: later
// changes don't restart it).
export const pick = (room: Room, playerId: string, option: number, now = Date.now()): Result => {
  const question = room.quiz.questions[room.index];
  if (room.phase !== "question" || !question) return fail("Answers are closed.");
  if (!Number.isInteger(option) || option < 0 || option >= question.options.length) return fail("No such option.");
  if (!room.players.some((p) => p.id === playerId)) return fail("You are not in this game.");
  const players = room.players.map((p) => (p.id === playerId ? { ...p, pick: option } : p));
  const everyone = room.quiz.settings.closeOnAllAnswered && players.every((p) => p.pick !== null);
  return ok({ ...room, players, closingAt: room.closingAt ?? (everyone ? now + CLOSING_MS : null) });
};

export const close = (room: Room): Result => {
  const question = room.quiz.questions[room.index];
  if (room.phase !== "question" || !question) return fail("There is no open question.");
  const players = room.players.map((p) => {
    const gain = p.pick === null ? 0 : (question.options[p.pick]?.points ?? 0);
    return { ...p, gain, score: p.score + gain };
  });
  return ok({ ...room, phase: "reveal", players, deadline: null, closingAt: null });
};

// Whether the players can see the standings in this phase.
export const standingsShown = (room: Room) => room.phase === "standings" || (room.phase === "reveal" && !room.quiz.settings.hideStandings);

export const next = (room: Room, now = Date.now()): Result => {
  if (room.phase === "picture") return ok(open(room, room.index, now));
  if (room.phase !== "reveal" && room.phase !== "standings") return fail("Close the question first.");
  if (room.index >= room.quiz.questions.length - 1) return ok({ ...room, phase: "podium" });
  if (room.phase === "reveal" && room.quiz.questions[room.index]?.standingsAfter) return ok({ ...room, phase: "standings" });
  // The standings just shown become the base the next +N and ▲/▼ count from.
  const ranks = new Map(standings(room.players).map((s) => [s.id, s.rank]));
  const rebase = standingsShown(room);
  const players = room.players.map((p) => ({
    ...p,
    pick: null,
    gain: 0,
    ...(rebase && { baseScore: p.score, baseRank: ranks.get(p.id) ?? 1 }),
  }));
  return ok(show({ ...room, players }, room.index + 1, now));
};

export const end = (room: Room): Result => ok({ ...room, phase: "ended" });

// Highest score first; ties share a rank and are listed by nickname.
export const standings = (players: Player[]): Standing[] =>
  players
    .toSorted((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname, undefined, { sensitivity: "base" }))
    .map(({ id, nickname, avatar, score, baseScore, baseRank }) => ({
      id,
      nickname,
      avatar,
      score,
      gain: score - baseScore,
      prevRank: baseRank,
      rank: 1 + players.filter((other) => other.score > score).length,
    }));
