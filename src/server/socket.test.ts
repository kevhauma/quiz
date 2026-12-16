import { describe, expect, it } from "vitest";
import type { WebSocket } from "ws";
import { DEFAULT_SETTINGS, type ClientMessage, type Quiz, type ServerMessage } from "../shared/protocol.ts";
import { join } from "./game/room.ts";
import { createLive, isLive, startSolo, type Client, type Live } from "./rooms.ts";
import { handle } from "./socket.ts";

const quiz: Quiz = { title: "Test", settings: DEFAULT_SETTINGS, questions: [{ text: "Q1", options: [{ text: "A", points: 1 }, { text: "B", points: 0 }] }] };

const liveWithPlayer = (mode: Live["mode"]) => {
  const live = createLive(1, 1, quiz, mode);
  const joined = join(live.room, { id: "ann", nickname: "Ann", avatar: "a" });
  if (!joined.ok) throw new Error(joined.error);
  live.room = joined.room;
  return live;
};

const screen = (role: Client["role"], playerId?: string) => {
  const sent: ServerMessage[] = [];
  const ws = { readyState: 1, OPEN: 1, send: (data: string) => sent.push(JSON.parse(data)) } as unknown as WebSocket;
  const client: Client = { ws, role, ip: "", playerId };
  return { client, sent };
};

const hostMessages: ClientMessage[] = [
  ...(["start", "close", "next", "end", "playAgain", "picture"] as const).map((action) => ({ type: "host", action }) as const),
  { type: "judge", answer: 0 },
  { type: "mode", mode: "phone" },
];

const refusesAll = (role: Client["role"], mode: Live["mode"]) => {
  const live = liveWithPlayer(mode);
  const { client, sent } = screen(role, role === "player" ? "ann" : undefined);
  for (const message of hostMessages) handle(live, client, message);
  expect(sent.map((m) => m.type === "error" && m.message)).toEqual(hostMessages.map(() => "Only the quizmaster can do that."));
  expect([isLive(live), live.room.phase, live.mode]).toEqual([true, "lobby", mode]);
};

describe("handle: who may run the game", () => {
  it("refuses every host message from a player", () => {
    refusesAll("player", "pc");
    refusesAll("player", "phone");
  });

  it("refuses them from the display in phone control", () => refusesAll("display", "phone"));

  it("lets the remote run the game, and the display in PC control", () => {
    for (const [role, mode] of [["remote", "phone"], ["remote", "pc"], ["display", "pc"]] as const) {
      const live = liveWithPlayer(mode);
      const { client } = screen(role);
      handle(live, client, { type: "host", action: "start" });
      expect(live.room.phase).toBe("question");
      handle(live, client, { type: "host", action: "end" });
      expect(isLive(live)).toBe(false);
    }
  });
});

describe("solo", () => {
  it("seats the owner, opens question 1, and reveals as soon as they pick", () => {
    const live = createLive(1, undefined, quiz, "solo");
    startSolo(live, "  Kim  ");
    expect([live.room.phase, live.room.players.map((p) => p.nickname)]).toEqual(["question", ["Kim"]]);
    const { client } = screen("display", live.room.players[0]!.id);
    handle(live, client, { type: "pick", option: 0 });
    handle(live, client, { type: "mode", mode: "pc" });
    expect([live.room.phase, live.room.players[0]!.score, live.room.players[0]!.right, live.mode]).toEqual(["reveal", 1, 1, "solo"]);
    handle(live, client, { type: "host", action: "end" });
  });
});
