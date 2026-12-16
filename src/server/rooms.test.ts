import { describe, expect, it } from "vitest";
import type { WebSocket } from "ws";
import { DEFAULT_SETTINGS, type Quiz } from "../shared/protocol.ts";
import { answer, close, join, judge, next, pick, start, vote, type Result, type Room } from "./game/room.ts";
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

describe("viewFor a free question", () => {
  const freeQuiz: Quiz = { ...quiz, questions: [{ type: "free", text: "Fruit?", prizes: [3, 2], penalty: 2, votes: 1 }] };
  const live = createLive(1, 1, freeQuiz, "phone");
  live.room = ["ann", "bob", "cy"].reduce((room, id) => unwrap(join(room, { id, nickname: id, avatar: id })), live.room);
  live.room = unwrap(start(live.room));
  live.room = unwrap(answer(live.room, "ann", "pear"));
  live.room = unwrap(answer(live.room, "bob", "rude"));
  live.room = unwrap(close(live.room));
  const at = (id: string) => live.room.answers.findIndex((a) => a.playerId === id);
  live.room = unwrap(vote(live.room, "cy", at("ann")));
  live.room = unwrap(judge(live.room, at("ann")));
  live.room = unwrap(judge(live.room, at("bob")));
  live.room = unwrap(judge(live.room, at("bob")));
  const [ann, display, remote] = [client("player", "ann"), client("display"), client("remote")];

  it("at the vote: anonymous, penalties hidden from players, counts and places for the quizmaster only", () => {
    const byPlayer = (screen: Client, id: string) => viewFor(live, screen).answers?.[at(id)];
    expect(byPlayer(ann, "ann")).toEqual({ text: "pear", penalised: false, votes: null, place: null, yours: true, voted: false });
    expect(byPlayer(ann, "bob")).toMatchObject({ text: "rude", penalised: false, votes: null });
    expect(byPlayer(display, "bob")).toMatchObject({ text: "rude", penalised: true, votes: null });
    expect(byPlayer(remote, "bob")).toMatchObject({ text: "rude", penalised: true, votes: 0 });
    expect(byPlayer(remote, "ann")).toMatchObject({ votes: 1, place: 0 });
    expect(byPlayer(client("player", "cy"), "ann")?.voted).toBe(true);
    expect(viewFor(live, ann).you?.voteCap).toBe(1);
  });

  it("at the reveal: winners first with their author, votes and points, penalised last", () => {
    live.room = unwrap(next(live.room));
    expect(viewFor(live, display).reveal?.options).toEqual([
      { text: "pear", points: 3, count: 1, pickers: ["ann"] },
      { text: "rude", points: -2, count: 0, pickers: ["bob"] },
    ]);
    expect(viewFor(live, ann).you?.gain).toBe(3);
  });
});
