// The game itself, with no I/O: every step takes a room and returns the next room or an error.
// The room manager (rooms.ts) holds the live copies and sends the results to the sockets.

export type Option = { text: string; points: number };
// timer: undefined follows the quiz setting, null is "no timer", a number overrides the length in seconds.
export type Question = { text: string; options: Option[]; timer?: number | null };
export type Settings = { timer: number | null; closeOnTimeout: boolean; closeOnAllAnswered: boolean };
export type Quiz = { title: string; settings: Settings; questions: Question[] };
export type Phase = "lobby" | "question" | "reveal" | "podium" | "ended";

export type Player = {
  id: string;
  nickname: string;
  avatar: string;
  score: number;
  pick: number | null;
  // Points from the question just closed, and the rank held before it (for the ▲/▼ on the scoreboard).
  gain: number;
  prevRank: number;
};

// deadline: when the open question's timer runs out. closingAt: when "everyone has answered" closes it. Both in ms.
export type Room = { quiz: Quiz; phase: Phase; index: number; players: Player[]; deadline: number | null; closingAt: number | null };
export type Result = { ok: true; room: Room } | { ok: false; error: string };

export type Standing = Pick<Player, "id" | "nickname" | "avatar" | "score" | "gain" | "prevRank"> & { rank: number };

export const MAX_PLAYERS = 16;
export const CLOSING_MS = 3000;
export const DEFAULT_SETTINGS: Settings = { timer: null, closeOnTimeout: true, closeOnAllAnswered: false };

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
  return ok({ ...room, players: [...room.players, { ...player, nickname, score: 0, pick: null, gain: 0, prevRank: 1 }] });
};

export const start = (room: Room, now = Date.now()): Result =>
  room.phase !== "lobby"
    ? fail("The game has already started.")
    : room.players.length === 0
      ? fail("Wait for at least one player.")
      : ok(open(room, 0, now));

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
  const before = new Map(standings(room.players).map((s) => [s.id, s.rank]));
  const players = room.players.map((p) => {
    const gain = p.pick === null ? 0 : (question.options[p.pick]?.points ?? 0);
    return { ...p, gain, score: p.score + gain, prevRank: before.get(p.id) ?? 1 };
  });
  return ok({ ...room, phase: "reveal", players, deadline: null, closingAt: null });
};

export const next = (room: Room, now = Date.now()): Result => {
  if (room.phase !== "reveal") return fail("Close the question first.");
  if (room.index >= room.quiz.questions.length - 1) return ok({ ...room, phase: "podium" });
  return ok(open({ ...room, players: room.players.map((p) => ({ ...p, pick: null, gain: 0 })) }, room.index + 1, now));
};

export const end = (room: Room): Result => ok({ ...room, phase: "ended" });

// Highest score first; ties share a rank and are listed by nickname.
export const standings = (players: Player[]): Standing[] =>
  players
    .toSorted((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname, undefined, { sensitivity: "base" }))
    .map(({ id, nickname, avatar, score, gain, prevRank }) => ({
      id,
      nickname,
      avatar,
      score,
      gain,
      prevRank,
      rank: 1 + players.filter((other) => other.score > score).length,
    }));
