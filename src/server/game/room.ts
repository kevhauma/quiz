// The game itself, with no I/O: every step takes a room and returns the next room or an error.
// The room manager (rooms.ts) holds the live copies and sends the results to the sockets.

export type Option = { text: string; points: number };
export type Question = { text: string; options: Option[] };
export type Quiz = { title: string; questions: Question[] };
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

export type Room = { quiz: Quiz; phase: Phase; index: number; players: Player[] };
export type Result = { ok: true; room: Room } | { ok: false; error: string };

export type Standing = Pick<Player, "id" | "nickname" | "avatar" | "score" | "gain" | "prevRank"> & { rank: number };

export const MAX_PLAYERS = 16;

const ok = (room: Room): Result => ({ ok: true, room });
const fail = (error: string): Result => ({ ok: false, error });
const sameName = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base" }) === 0;

export const createRoom = (quiz: Quiz): Room => ({ quiz, phase: "lobby", index: 0, players: [] });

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

export const start = (room: Room): Result =>
  room.phase !== "lobby"
    ? fail("The game has already started.")
    : room.players.length === 0
      ? fail("Wait for at least one player.")
      : ok({ ...room, phase: "question", index: 0 });

// The last pick before Close is the answer.
export const pick = (room: Room, playerId: string, option: number): Result => {
  const question = room.quiz.questions[room.index];
  if (room.phase !== "question" || !question) return fail("Answers are closed.");
  if (!Number.isInteger(option) || option < 0 || option >= question.options.length) return fail("No such option.");
  if (!room.players.some((p) => p.id === playerId)) return fail("You are not in this game.");
  return ok({ ...room, players: room.players.map((p) => (p.id === playerId ? { ...p, pick: option } : p)) });
};

export const close = (room: Room): Result => {
  const question = room.quiz.questions[room.index];
  if (room.phase !== "question" || !question) return fail("There is no open question.");
  const before = new Map(standings(room.players).map((s) => [s.id, s.rank]));
  const players = room.players.map((p) => {
    const gain = p.pick === null ? 0 : (question.options[p.pick]?.points ?? 0);
    return { ...p, gain, score: p.score + gain, prevRank: before.get(p.id) ?? 1 };
  });
  return ok({ ...room, phase: "reveal", players });
};

export const next = (room: Room): Result => {
  if (room.phase !== "reveal") return fail("Close the question first.");
  const last = room.index >= room.quiz.questions.length - 1;
  return ok({
    ...room,
    phase: last ? "podium" : "question",
    index: last ? room.index : room.index + 1,
    players: last ? room.players : room.players.map((p) => ({ ...p, pick: null, gain: 0 })),
  });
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
