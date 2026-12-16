// Live rooms: held in memory only, never written to the database. Each wraps a game (game/room.ts) with its
// screens, its secret links and the device tokens that let players back into their seat.
import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { Router } from "express";
import type { WebSocket } from "ws";
import { z } from "zod";
import type { Mode, Quiz, ServerMessage, View } from "../shared/protocol.ts";
import { clearSessionCookie, currentUser, requireUser } from "./auth.ts";
import { db } from "./db.ts";
import { config } from "./env.ts";
import {
  answerPoints, autoCloseAt, close, hasAnswered, join, start, standings, standingsShown, timerSeconds, voteCap, type Answer, type Result, type Room, createRoom,
} from "./game/room.ts";
import { sweepImages } from "./images.ts";
import { findQuiz } from "./quizzes.ts";

export type Client = { ws: WebSocket; role: "display" | "remote" | "player"; ip: string; playerId?: string; lastReactAt?: number };

export type Live = {
  code: string;
  ownerId: number;
  // undefined for a quick quiz (fetched questions, no saved quiz), which can't be played again.
  quizId: number | undefined;
  quiz: Quiz;
  mode: Mode;
  displayToken: string;
  remoteToken: string;
  room: Room;
  clients: Set<Client>;
  devices: Map<string, string>; // device token → player id
  hostSeenAt: number;
  autoClose?: NodeJS.Timeout;
  // The host's "Fullscreen picture" toggle: the TV view only, reset on every new phase.
  fullPicture: boolean;
};

// No look-alikes: no 0/O, no 1/I/L.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const HOST_TIMEOUT_MS = 30 * 60 * 1000;

const rooms = new Map<string, Live>();
let avatars: string[] = [];

export const setAvatars = (list: string[]) => void (avatars = list);
export const isAvatar = (file: string) => avatars.includes(file);

const secret = () => randomBytes(24).toString("base64url");
const newCode = (): string => {
  const code = Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
  return rooms.has(code) ? newCode() : code;
};

const find = (test: (live: Live) => boolean) => [...rooms.values()].find(test);
export const liveFor = (ownerId: number) => find((l) => l.ownerId === ownerId);
export const byCode = (code: string) => rooms.get(code);
export const byDisplayToken = (token: string) => find((l) => l.displayToken === token);
export const byRemoteToken = (token: string) => find((l) => l.remoteToken === token);
export const isLive = (live: Live) => rooms.get(live.code) === live;

export const links = (live: Live) => ({ code: live.code, displayUrl: `/display/${live.displayToken}`, remoteUrl: `/remote/${live.remoteToken}` });

// Takes its own copy of the quiz, so editing the quiz during a game changes nothing.
export const createLive = (ownerId: number, quizId: number | undefined, quiz: Quiz, mode: Mode): Live => {
  const live: Live = {
    code: newCode(),
    ownerId,
    quizId,
    quiz: structuredClone(quiz),
    mode,
    displayToken: secret(),
    remoteToken: secret(),
    room: createRoom(structuredClone(quiz)),
    clients: new Set(),
    devices: new Map(),
    hostSeenAt: Date.now(),
    fullPicture: false,
  };
  rooms.set(live.code, live);
  return live;
};

export const send = (client: Client, message: ServerMessage) => {
  if (client.ws.readyState === client.ws.OPEN) client.ws.send(JSON.stringify(message));
};

export const canControl = (live: Live, client: Client) => client.role === "remote" || (client.role === "display" && live.mode !== "phone");

// A free question's reveal order: winners by place, then by votes, penalised answers last.
const byResult = (a: Answer, b: Answer) =>
  (a.place ?? Infinity) - (b.place ?? Infinity) || Number(a.penalised) - Number(b.penalised) || b.voters.length - a.voters.length;

const freeReveal = (room: Room) => {
  const question = room.quiz.questions[room.index];
  if (room.phase !== "reveal" || question?.type !== "free") return [];
  const sorted = room.answers.toSorted(byResult);
  return sorted.map((a) => {
    const author = room.players.find((p) => p.id === a.playerId);
    return { text: a.text, points: answerPoints(question, a), count: a.voters.length, pickers: author ? [author.avatar] : [] };
  });
};

const choiceReveal = (room: Room) => {
  const question = room.quiz.questions[room.index];
  if (room.phase !== "reveal" || !question || question.type === "free") return [];
  return question.options.map((o, i) => {
    const pickers = room.players.filter((p) => p.pick === i).map((p) => p.avatar);
    // Bars: anonymous for everyone, the remote included.
    return { text: o.text, points: o.points, count: pickers.length, pickers: question.reveal === "bars" ? null : pickers };
  });
};

export const viewFor = (live: Live, client: Client): View => {
  const { room } = live;
  const question = room.quiz.questions[room.index];
  const free = question?.type === "free" ? question : null;
  const control = canControl(live, client);
  const revealed = free ? freeReveal(room) : choiceReveal(room);
  const connected = new Set([...live.clients].map((c) => c.playerId));
  const ranked = standingsShown(room) || room.phase === "podium" ? standings(room.players) : null;
  const me = client.playerId ? room.players.find((p) => p.id === client.playerId) : undefined;
  const remoteConnected = [...live.clients].some((c) => c.role === "remote");
  const now = Date.now();
  const seconds = timerSeconds(room.quiz, room.index);
  return {
    code: live.code,
    title: room.quiz.title,
    phase: room.phase,
    mode: live.mode,
    index: room.index,
    total: room.quiz.questions.length,
    joinUrl: `${config.publicUrl}/join/${live.code}`,
    avatars,
    players: room.players.map((p) => ({ id: p.id, nickname: p.nickname, avatar: p.avatar, answered: hasAnswered(p), connected: connected.has(p.id) })),
    question:
      question && (room.phase === "picture" || room.phase === "question" || room.phase === "vote" || room.phase === "reveal")
        ? {
            text: question.text,
            options: question.type === "free" ? revealed.map((o) => o.text) : question.options.map((o) => o.text),
            image: question.image ?? null,
            free: free && { prizes: free.prizes, penalty: free.penalty },
          }
        : null,
    fullPicture: room.phase === "picture" || (live.fullPicture && (room.phase === "question" || room.phase === "reveal")),
    // The TV preloads the next question's picture during the reveal.
    nextImage: client.role === "display" && (room.phase === "reveal" || room.phase === "standings") ? (room.quiz.questions[room.index + 1]?.image?.src ?? null) : null,
    timer: room.phase === "question" && room.deadline !== null && seconds !== null ? { seconds, endsIn: room.deadline - now } : null,
    closingIn: room.phase === "question" && room.closingAt !== null ? room.closingAt - now : null,
    answers:
      free && room.phase === "vote"
        ? room.answers.map((a) => ({
            text: a.text,
            penalised: control && a.penalised,
            votes: control ? a.voters.length : null,
            place: control ? a.place : null,
            yours: a.playerId === client.playerId,
            voted: !!client.playerId && a.voters.includes(client.playerId),
          }))
        : null,
    reveal: question && room.phase === "reveal" ? { options: revealed } : null,
    standings: standingsShown(room) ? ranked : null,
    podium: room.phase === "podium" ? ranked : null,
    you:
      client.role === "player" || client.playerId
        ? { id: me?.id ?? null, pick: me?.pick ?? null, answer: me?.answer ?? null, voteCap: me ? voteCap(room, me.id) : 0, gain: me?.gain ?? 0, score: me?.score ?? 0, right: me?.right ?? 0, standing: ranked?.find((s) => s.id === me?.id) ?? null }
        : null,
    control: control ? { canStart: room.players.length > 0, canPlayAgain: live.quizId !== undefined } : null,
    remoteUrl: client.role === "display" && live.mode === "phone" && !remoteConnected ? `${config.publicUrl}/remote/${live.remoteToken}` : null,
    reactions: room.quiz.settings.reactions,
  };
};

export const broadcast = (live: Live) => live.clients.forEach((client) => send(client, { type: "view", view: viewFor(live, client) }));

export const broadcastMessage = (live: Live, message: ServerMessage) => live.clients.forEach((client) => send(client, message));

// Called once when a game reaches the podium: keeps the final standings and the quiz as it was played.
// The quiz may have been deleted during the game: its id then becomes null, as `on delete set null` would.
export const saveResult = (live: Live, room: Room) => {
  const finalStandings = standings(room.players).map(({ rank, nickname, avatar, score }) => ({ rank, nickname, avatar, score }));
  const quick = live.quizId === undefined ? 1 : 0;
  db().prepare("insert into results (quiz_id, owner_id, quiz, standings, played_at, quick) values ((select id from quizzes where id = ?), ?, ?, ?, ?, ?)")
    .run(live.quizId ?? null, live.ownerId, JSON.stringify(live.quiz), JSON.stringify(finalStandings), Date.now(), quick);
};

// Every room change goes through here, so the auto-close timer always matches the room.
const setRoom = (live: Live, room: Room) => {
  if (room.phase !== live.room.phase || room.index !== live.room.index) live.fullPicture = false;
  live.room = room;
  clearTimeout(live.autoClose);
  const at = autoCloseAt(room);
  if (at !== null)
    live.autoClose = setTimeout(() => {
      const result = close(live.room);
      if (isLive(live) && autoCloseAt(live.room) === at && result.ok) setRoom(live, result.room);
    }, at - Date.now());
  broadcast(live);
};

// Seats the owner as the only player and opens the first question, so the timer runs from the start.
export const startSolo = (live: Live, name: string) => {
  const nickname = Array.from(name.trim()).slice(0, 20).join("") || "You";
  const joined = join(live.room, { id: randomUUID(), nickname, avatar: avatars[0] ?? "" });
  const started = joined.ok ? start(joined.room) : joined;
  if (started.ok) setRoom(live, started.room);
};

export const apply = (live: Live, client: Client, result: Result) => {
  if (!result.ok) return send(client, { type: "error", message: result.error });
  setRoom(live, result.room);
};

// Everyone is disconnected and nothing is kept.
export const endLive = (live: Live, goodbye: (client: Client) => ServerMessage) => {
  rooms.delete(live.code);
  clearTimeout(live.autoClose);
  live.clients.forEach((client) => {
    send(client, goodbye(client));
    client.ws.close();
  });
  live.clients.clear();
};

export const ended = (): ServerMessage => ({ type: "gone", reason: "The quizmaster ended this room." });

// "Play again": a new room with the same quiz. The display and remote follow; players have to rejoin.
export const playAgain = (live: Live) => {
  const fresh = createLive(live.ownerId, live.quizId, live.quiz, live.mode);
  endLive(live, (client) =>
    client.role === "display"
      ? { type: "gone", reason: "New game", redirect: `/display/${fresh.displayToken}` }
      : client.role === "remote"
        ? { type: "gone", reason: "New game", redirect: `/remote/${fresh.remoteToken}` }
        : { type: "gone", reason: "The quizmaster started a new game with the same quiz.", nextCode: fresh.code },
  );
};

// If no host is connected for 30 minutes, the room ends.
setInterval(() => {
  const now = Date.now();
  rooms.forEach((live) => {
    if ([...live.clients].some((client) => canControl(live, client))) live.hostSeenAt = now;
    else if (now - live.hostSeenAt > HOST_TIMEOUT_MS)
      endLive(live, () => ({ type: "gone", reason: "No quizmaster was connected for 30 minutes, so the room ended." }));
  });
}, 60 * 1000).unref();

const StartRoom = z.object({ quizId: z.number().int(), mode: z.enum(["pc", "phone"]), replace: z.boolean().optional() });

export const roomRouter = Router();

roomRouter.post("/api/rooms", requireUser, (req, res) => {
  const parsed = StartRoom.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json({ error: "Pick a quiz and a control mode." });
  const user = currentUser(res);
  const quiz = findQuiz(user.id, parsed.data.quizId);
  if (!quiz) return void res.status(404).json({ error: "That quiz doesn't exist." });
  const running = liveFor(user.id);
  if (running && !parsed.data.replace) return void res.status(409).json({ error: "You already have a running room." });
  if (running) endLive(running, ended);
  res.status(201).json(links(createLive(user.id, quiz.id, { title: quiz.title, settings: quiz.settings, questions: quiz.questions }, parsed.data.mode)));
});

roomRouter.get("/api/rooms/live", requireUser, (_req, res) => {
  const live = liveFor(currentUser(res).id);
  res.json(live ? links(live) : null);
});

roomRouter.delete("/api/rooms/live", requireUser, (_req, res) => {
  const live = liveFor(currentUser(res).id);
  if (live) endLive(live, ended);
  res.sendStatus(204);
});

// Deleting the account deletes its sessions and quizzes (cascade), its pending and rejected pool submissions, and ends
// its live room. Its approved pool questions stay, without a submitter.
roomRouter.delete("/api/account", requireUser, (_req, res) => {
  const user = currentUser(res);
  const live = liveFor(user.id);
  if (live) endLive(live, ended);
  db().transaction(() => {
    db().prepare("delete from pool_questions where submitter_id = ? and status != 'approved'").run(user.id);
    db().prepare("delete from users where id = ?").run(user.id);
  })();
  sweepImages();
  clearSessionCookie(res).sendStatus(204);
});
