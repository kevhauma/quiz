// The game itself, with no I/O: every step takes a room and returns the next room or an error.
// The room manager (rooms.ts) holds the live copies and sends the results to the sockets.
import { CLOSING_MS, MAX_ANSWER_LENGTH, type FreeQuestion, type Phase, type Quiz, type Standing } from "../../shared/protocol.ts";

export type Player = {
  id: string;
  nickname: string;
  avatar: string;
  score: number;
  pick: number | null;
  // A free question's typed answer.
  answer: string | null;
  // Points from the question just closed.
  gain: number;
  // Score and rank on the last standings shown, so the board's +N and ▲/▼ include moves made while it was hidden.
  baseScore: number;
  baseRank: number;
};

// A free question's answer after close. place: 0 for 1st; never shared, and never with a penalty.
export type Answer = { playerId: string; text: string; voters: string[]; place: number | null; penalised: boolean };

// deadline: when the open question's timer runs out. closingAt: when "everyone has answered" closes it. Both in ms.
// answers: a free question's answers in their shuffled order, from close until the next question.
export type Room = { quiz: Quiz; phase: Phase; index: number; players: Player[]; deadline: number | null; closingAt: number | null; answers: Answer[] };
export type Result = { ok: true; room: Room } | { ok: false; error: string };

export const MAX_PLAYERS = 16;

const ok = (room: Room): Result => ({ ok: true, room });
const fail = (error: string): Result => ({ ok: false, error });
const sameName = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: "base" }) === 0;

// Fisher–Yates.
const shuffled = <T,>(list: T[]): T[] => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
};

// Questions marked shuffle get their option order fixed here, once per game.
export const createRoom = (quiz: Quiz): Room => {
  const questions = quiz.questions.map((q) => (q.type !== "free" && q.shuffle ? { ...q, options: shuffled(q.options) } : q));
  return { quiz: { ...quiz, questions }, phase: "lobby", index: 0, players: [], deadline: null, closingAt: null, answers: [] };
};

export const timerSeconds = (quiz: Quiz, index: number): number | null => {
  const timer = quiz.questions[index]?.timer;
  return timer === undefined ? quiz.settings.timer : timer;
};

// Opens question `index`: answers open and its timer starts.
const open = (room: Room, index: number, now: number): Room => {
  const seconds = timerSeconds(room.quiz, index);
  return { ...room, phase: "question", index, deadline: seconds === null ? null : now + seconds * 1000, closingAt: null, answers: [] };
};

// Shows question `index`: its picture step first if it has a picture, otherwise straight to open answers.
const show = (room: Room, index: number, now: number): Room =>
  room.quiz.questions[index]?.image ? { ...room, phase: "picture", index, deadline: null, closingAt: null, answers: [] } : open(room, index, now);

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
  return ok({ ...room, players: [...room.players, { ...player, nickname, score: 0, pick: null, answer: null, gain: 0, baseScore: 0, baseRank: 1 }] });
};

export const start = (room: Room, now = Date.now()): Result =>
  room.phase !== "lobby"
    ? fail("The game has already started.")
    : room.players.length === 0
      ? fail("Wait for at least one player.")
      : ok(show(room, 0, now));

export const hasAnswered = (player: Player) => player.pick !== null || player.answer !== null;

// The last pick or answer before Close counts. The last player to answer starts the closing countdown (once: later
// changes don't restart it).
const setAnswer = (room: Room, playerId: string, change: Partial<Player>, now: number): Result => {
  if (!room.players.some((p) => p.id === playerId)) return fail("You are not in this game.");
  const players = room.players.map((p) => (p.id === playerId ? { ...p, ...change } : p));
  const everyone = room.quiz.settings.closeOnAllAnswered && players.every(hasAnswered);
  return ok({ ...room, players, closingAt: room.closingAt ?? (everyone ? now + CLOSING_MS : null) });
};

export const pick = (room: Room, playerId: string, option: number, now = Date.now()): Result => {
  const question = room.quiz.questions[room.index];
  if (room.phase !== "question" || !question) return fail("Answers are closed.");
  if (question.type === "free") return fail("Type your answer.");
  if (!Number.isInteger(option) || option < 0 || option >= question.options.length) return fail("No such option.");
  return setAnswer(room, playerId, { pick: option }, now);
};

// A blank answer is no answer.
export const answer = (room: Room, playerId: string, text: string, now = Date.now()): Result => {
  const question = room.quiz.questions[room.index];
  if (room.phase !== "question" || !question) return fail("Answers are closed.");
  if (question.type !== "free") return fail("Pick one of the options.");
  const trimmed = text.trim();
  if (Array.from(trimmed).length > MAX_ANSWER_LENGTH) return fail(`Keep your answer to ${MAX_ANSWER_LENGTH} characters.`);
  return setAnswer(room, playerId, { answer: trimmed || null }, now);
};

// A choice question scores its picks here. A free question shuffles its answers for the vote (or, with none, goes
// straight to an empty reveal) and scores at confirm.
export const close = (room: Room): Result => {
  const question = room.quiz.questions[room.index];
  if (room.phase !== "question" || !question) return fail("There is no open question.");
  const closed = { ...room, deadline: null, closingAt: null };
  if (question.type === "free") {
    const answers = shuffled(room.players.flatMap((p) => (p.answer === null ? [] : [{ playerId: p.id, text: p.answer, voters: [], place: null, penalised: false }])));
    return ok({ ...closed, phase: answers.length ? "vote" : "reveal", answers });
  }
  const players = room.players.map((p) => {
    const gain = p.pick === null ? 0 : (question.options[p.pick]?.points ?? 0);
    return { ...p, gain, score: p.score + gain };
  });
  return ok({ ...closed, phase: "reveal", players });
};

const freeQuestion = (room: Room): FreeQuestion | undefined => {
  const question = room.quiz.questions[room.index];
  return room.phase === "vote" && question?.type === "free" ? question : undefined;
};

export const voteCap = (room: Room, playerId: string): number => {
  const question = freeQuestion(room);
  if (!question) return 0;
  const votes = question.votes === 1 ? 1 : question.prizes.length;
  return Math.min(votes, room.answers.filter((a) => a.playerId !== playerId).length);
};

export const answerPoints = (question: FreeQuestion, answer: Answer) =>
  answer.place !== null ? (question.prizes[answer.place] ?? 0) : answer.penalised ? -question.penalty : 0;

const setAnswerAt = (room: Room, index: number, change: Partial<Answer>): Room => ({
  ...room,
  answers: room.answers.map((a, i) => (i === index ? { ...a, ...change } : a)),
});

// Toggles a vote. A penalised answer keeps its votes, and its voters don't get them back. With a single vote, voting
// for another answer moves it.
export const vote = (room: Room, playerId: string, index: number): Result => {
  const target = room.answers[index];
  if (!freeQuestion(room)) return fail("Voting is closed.");
  if (!room.players.some((p) => p.id === playerId)) return fail("You are not in this game.");
  if (!target) return fail("No such answer.");
  if (target.playerId === playerId) return fail("You can't vote for your own answer.");
  if (target.penalised) return fail("That answer has a penalty.");
  if (target.voters.includes(playerId)) return ok(setAnswerAt(room, index, { voters: target.voters.filter((v) => v !== playerId) }));
  const cap = voteCap(room, playerId);
  const used = room.answers.flatMap((a, i) => (a.voters.includes(playerId) ? [i] : []));
  let next = room;
  if (used.length >= cap) {
    const only = used.length === 1 ? used[0]! : -1;
    if (cap !== 1 || room.answers[only]?.penalised) return fail("You've used all your votes. Take one back first.");
    next = setAnswerAt(room, only, { voters: room.answers[only]!.voters.filter((v) => v !== playerId) });
  }
  return ok(setAnswerAt(next, index, { voters: [...target.voters, playerId] }));
};

// The quizmaster's toggle: an answer takes the next free place, or gives its place back.
export const place = (room: Room, index: number): Result => {
  const question = freeQuestion(room);
  const target = room.answers[index];
  if (!question) return fail("There is nothing to judge.");
  if (!target) return fail("No such answer.");
  if (target.place !== null) return ok(setAnswerAt(room, index, { place: null }));
  if (target.penalised) return fail("Take its penalty back first.");
  const taken = new Set(room.answers.map((a) => a.place));
  const free = question.prizes.findIndex((_, p) => !taken.has(p));
  if (free === -1) return fail("Every prize is given. Take a place back first.");
  return ok(setAnswerAt(room, index, { place: free }));
};

// The quizmaster's toggle: a penalised answer stays on every screen, marked, and takes no more votes.
export const penalise = (room: Room, index: number): Result => {
  const question = freeQuestion(room);
  const target = room.answers[index];
  if (!question) return fail("There is nothing to judge.");
  if (!target) return fail("No such answer.");
  if (question.penalty <= 0) return fail("This question has no penalty.");
  if (target.place !== null) return fail("Take its place back first.");
  return ok(setAnswerAt(room, index, { penalised: !target.penalised }));
};

// Places and penalties score now; unused prizes aren't awarded.
const confirm = (room: Room, question: FreeQuestion): Result => {
  const players = room.players.map((p) => {
    const own = room.answers.find((a) => a.playerId === p.id);
    const gain = own ? answerPoints(question, own) : 0;
    return { ...p, gain, score: p.score + gain };
  });
  return ok({ ...room, phase: "reveal", players });
};

// Whether the players can see the standings in this phase.
export const standingsShown = (room: Room) => room.phase === "standings" || (room.phase === "reveal" && !room.quiz.settings.hideStandings);

export const next = (room: Room, now = Date.now()): Result => {
  if (room.phase === "picture") return ok(open(room, room.index, now));
  const free = freeQuestion(room);
  if (free) return confirm(room, free);
  if (room.phase !== "reveal" && room.phase !== "standings") return fail("Close the question first.");
  if (room.index >= room.quiz.questions.length - 1) return ok({ ...room, phase: "podium" });
  if (room.phase === "reveal" && room.quiz.questions[room.index]?.standingsAfter) return ok({ ...room, phase: "standings" });
  // The standings just shown become the base the next +N and ▲/▼ count from.
  const ranks = new Map(standings(room.players).map((s) => [s.id, s.rank]));
  const rebase = standingsShown(room);
  const players = room.players.map((p) => ({
    ...p,
    pick: null,
    answer: null,
    gain: 0,
    ...(rebase && { baseScore: p.score, baseRank: ranks.get(p.id) ?? 1 }),
  }));
  return ok(show({ ...room, players }, room.index + 1, now));
};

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
