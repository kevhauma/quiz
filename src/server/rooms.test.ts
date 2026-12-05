import { describe, expect, it } from "vitest";
import type { WebSocket } from "ws";
import { DEFAULT_SETTINGS, type Quiz } from "../shared/protocol.ts";
import { close, join, pick, start, type Result, type Room } from "./game/room.ts";
import { createLive, viewFor, type Client } from "./rooms.ts";

const quiz: Quiz = {
  title: "Test",
  settings: DEFAULT_SETTINGS,
  questions: [{ text: "Q1", options: [{ text: "A", points: 1000 }, { text: "B", points: 0 }], reveal: "bars" }],
};

const unwrap = (result: Result): Room => {
  if (!result.ok) throw new Error(result.error);
  return result.room;
};

const client = (role: Client["role"], playerId?: string): Client => ({ ws: {} as WebSocket, role, ip: "", playerId });
const screens = [client("player", "ann"), client("display"), client("remote")];

describe("viewFor", () => {
  const live = createLive(1, 1, quiz, "phone");
  live.room = unwrap(pick(unwrap(start(unwrap(join(live.room, { id: "ann", nickname: "Ann", avatar: "a" })))), "ann", 0));

  it("shows no points while the question is open", () => {
    for (const screen of screens) {
      const view = viewFor(live, screen);
      expect(view.question?.options).toEqual(["A", "B"]);
      expect([view.reveal, view.standings, view.podium]).toEqual([null, null, null]);
    }
  });

  it("shows no pickers at a bars reveal, to any screen", () => {
    live.room = unwrap(close(live.room));
    for (const screen of screens) expect(viewFor(live, screen).reveal?.options.map((o) => [o.count, o.pickers])).toEqual([[1, null], [0, null]]);
  });
});
