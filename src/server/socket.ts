// The WebSocket endpoint (/ws) that every game screen talks to. Messages are validated here (trust boundary),
// then turned into game steps on the room manager.
import { randomUUID } from "node:crypto";
import type { IncomingMessage, Server } from "node:http";
import { WebSocketServer, type WebSocket } from "ws";
import { z } from "zod";
import { MAX_REACTION_LENGTH, type ClientMessage } from "../shared/protocol.ts";
import { config } from "./env.ts";
import { answer, close, join, judge, next, pick, start, vote } from "./game/room.ts";
import { createLimiter } from "./rate-limit.ts";
import {
  apply, broadcast, broadcastMessage, byCode, byDisplayToken, byRemoteToken, canControl, endLive, ended, isAvatar, isLive, playAgain, saveResult, send,
  type Client, type Live,
} from "./rooms.ts";

// ClientMessage (src/shared/protocol.ts) as the server checks it; `satisfies` keeps the two in step.
const ClientMessageSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("hello"),
    role: z.enum(["display", "remote", "player"]),
    token: z.string().max(64).optional(),
    code: z.string().max(6).optional(),
    deviceToken: z.string().max(64).optional(),
  }),
  z.object({ type: z.literal("join"), nickname: z.string().max(60), avatar: z.string().max(100) }),
  z.object({ type: z.literal("pick"), option: z.number().int() }),
  z.object({ type: z.literal("answer"), text: z.string().max(500) }),
  z.object({ type: z.literal("vote"), answer: z.number().int() }),
  z.object({ type: z.literal("judge"), answer: z.number().int() }),
  z.object({ type: z.literal("react"), emoji: z.string().max(MAX_REACTION_LENGTH) }),
  z.object({ type: z.literal("host"), action: z.enum(["start", "close", "next", "end", "playAgain", "picture"]) }),
  z.object({ type: z.literal("mode"), mode: z.enum(["pc", "phone"]) }),
]) satisfies z.ZodType<ClientMessage>;

// At most one reaction every 500 ms per player, so nobody can flood the screens.
const REACT_INTERVAL_MS = 500;

// Failed join attempts (unknown code, rejected join) per IP. Successful joins don't count, because a whole party
// usually shares one public IP.
const joinAttempts = createLimiter(10, 60 * 1000);
const tooMany = "Too many attempts. Wait a minute and try again.";

// Refuse sockets opened by other sites (the host's session cookie would otherwise ride along).
const sameOrigin = (req: IncomingMessage) => {
  const origin = req.headers.origin;
  if (!origin || !URL.canParse(origin)) return false;
  const url = new URL(origin);
  return url.origin === new URL(config.publicUrl).origin || url.host === req.headers.host;
};

const clientIp = (req: IncomingMessage) => {
  const header = config.ipHeader ? req.headers[config.ipHeader] : undefined;
  const value = Array.isArray(header) ? header[0] : header;
  return value?.split(",")[0]?.trim() || req.socket.remoteAddress || "unknown";
};

const hello = (client: Client, message: Extract<ClientMessage, { type: "hello" }>): Live | undefined => {
  if (message.role === "player" && joinAttempts.blocked(client.ip)) return void send(client, { type: "error", message: tooMany });
  const live =
    message.role === "display" ? byDisplayToken(message.token ?? "")
    : message.role === "remote" ? byRemoteToken(message.token ?? "")
    : byCode((message.code ?? "").toUpperCase());
  if (!live) {
    if (message.role === "player") joinAttempts.hit(client.ip);
    const reason = message.role === "player" ? "There is no game with that code." : "This link no longer works. Start the room again from My quizzes.";
    return void send(client, { type: "gone", reason });
  }
  client.role = message.role;
  if (message.role === "player" && message.deviceToken) client.playerId = live.devices.get(message.deviceToken);
  if (message.role === "display" && live.mode === "solo") client.playerId = live.room.players[0]?.id;
  live.clients.add(client);
  broadcast(live);
  return live;
};

const joinPlayer = (live: Live, client: Client, nickname: string, avatar: string) => {
  if (client.role !== "player" || client.playerId) return send(client, { type: "error", message: "You have already joined." });
  if (joinAttempts.blocked(client.ip)) return send(client, { type: "error", message: tooMany });
  if (!isAvatar(avatar)) return send(client, { type: "error", message: "Pick one of the avatars." });
  const id = randomUUID();
  const result = join(live.room, { id, nickname, avatar });
  if (!result.ok) {
    joinAttempts.hit(client.ip);
    return send(client, { type: "error", message: result.error });
  }
  const deviceToken = randomUUID();
  live.devices.set(deviceToken, id);
  client.playerId = id;
  send(client, { type: "joined", deviceToken });
  apply(live, client, result);
};

export const handle = (live: Live, client: Client, message: ClientMessage) => {
  if (message.type === "join") return joinPlayer(live, client, message.nickname, message.avatar);
  if (message.type === "pick") {
    if (!client.playerId) return;
    const result = pick(live.room, client.playerId, message.option);
    // Solo: the one pick is final, so the reveal comes at once.
    return apply(live, client, live.mode === "solo" && result.ok ? close(result.room) : result);
  }
  if (message.type === "answer" || message.type === "vote") {
    if (!client.playerId) return;
    const result = message.type === "answer" ? answer(live.room, client.playerId, message.text) : vote(live.room, client.playerId, message.answer);
    return apply(live, client, result);
  }
  if (message.type === "react") {
    const now = Date.now();
    if (!client.playerId || live.room.phase === "lobby" || !live.room.quiz.settings.reactions.includes(message.emoji) || now - (client.lastReactAt ?? 0) < REACT_INTERVAL_MS) return;
    client.lastReactAt = now;
    return broadcastMessage(live, { type: "reaction", emoji: message.emoji });
  }
  if (message.type !== "host" && message.type !== "mode" && message.type !== "judge") return;
  if (!canControl(live, client)) return send(client, { type: "error", message: "Only the quizmaster can do that." });
  if (message.type === "judge") {
    const result = judge(live.room, message.answer);
    return apply(live, client, result);
  }
  if (message.type === "mode") {
    if (live.mode === "solo") return;
    live.mode = message.mode;
    return broadcast(live);
  }
  switch (message.action) {
    case "picture": {
      const phase = live.room.phase;
      if (!live.room.quiz.questions[live.room.index]?.image || (phase !== "question" && phase !== "reveal")) return;
      live.fullPicture = !live.fullPicture;
      return broadcast(live);
    }
    case "start": return apply(live, client, start(live.room));
    case "close": return apply(live, client, close(live.room));
    case "next": {
      const result = next(live.room);
      if (result.ok && result.room.phase === "podium") saveResult(live, result.room);
      return apply(live, client, result);
    }
    case "end": return endLive(live, ended);
    case "playAgain":
      if (live.quizId === undefined) return send(client, { type: "error", message: "Start a new quick quiz to play again." });
      return live.room.phase === "podium" ? playAgain(live) : send(client, { type: "error", message: "Finish the quiz first." });
  }
};

const onConnection = (ws: WebSocket, req: IncomingMessage) => {
  const client: Client = { ws, role: "player", ip: clientIp(req) };
  let live: Live | undefined;
  // An oversized or malformed frame emits "error" (then the socket closes); unhandled, it would kill the process.
  ws.on("error", () => {});
  ws.on("message", (data) => {
    let raw: unknown;
    try {
      raw = JSON.parse(String(data));
    } catch {
      return;
    }
    const parsed = ClientMessageSchema.safeParse(raw);
    if (!parsed.success) return send(client, { type: "error", message: "That message wasn't understood." });
    if (parsed.data.type === "hello") {
      if (!live) live = hello(client, parsed.data);
      return;
    }
    if (live && isLive(live)) {
      // One failing step must not take down every room on the instance.
      try {
        handle(live, client, parsed.data);
      } catch (error) {
        console.error(error);
      }
    }
  });
  ws.on("close", () => {
    if (live?.clients.delete(client)) broadcast(live);
  });
};

export const attachSockets = (server: Server) => {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });
  server.on("upgrade", (req, socket, head) => {
    // Other upgrade requests (Vite's HMR socket in dev) belong to other listeners.
    if (new URL(req.url ?? "/", "http://localhost").pathname !== "/ws") return;
    if (!sameOrigin(req)) return void socket.destroy();
    wss.handleUpgrade(req, socket, head, (ws) => onConnection(ws, req));
  });
};
