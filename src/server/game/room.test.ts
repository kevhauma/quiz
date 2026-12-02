import { describe, expect, it } from "vitest";
import { close, createRoom, end, join, MAX_PLAYERS, next, pick, standings, start, type Quiz, type Result, type Room } from "./room.ts";

const quiz: Quiz = {
  title: "Test",
  questions: [
    { text: "Q1", options: [{ text: "A", points: 1000 }, { text: "B", points: 250 }, { text: "C", points: -200 }] },
    { text: "Q2", options: [{ text: "A", points: 0 }, { text: "B", points: 500 }] },
  ],
};

const unwrap = (result: Result): Room => {
  if (!result.ok) throw new Error(result.error);
  return result.room;
};
const errorOf = (result: Result): string => (result.ok ? "" : result.error);

const withPlayers = (...names: string[]): Room =>
  names.reduce((room, name, i) => unwrap(join(room, { id: name, nickname: name, avatar: `a${i}` })), createRoom(quiz));

describe("flow", () => {
  it("needs a player to start, then locks the room", () => {
    expect(errorOf(start(createRoom(quiz)))).toMatch(/at least one player/);
    const room = unwrap(start(withPlayers("Ann")));
    expect(room.phase).toBe("question");
    expect(room.index).toBe(0);
    expect(errorOf(join(room, { id: "late", nickname: "Late", avatar: "x" }))).toMatch(/already started/);
  });

  it("scores the last pick before Close; no answer scores 0", () => {
    let room = unwrap(start(withPlayers("Ann", "Bob", "Cy")));
    room = unwrap(pick(room, "Ann", 1));
    room = unwrap(pick(room, "Ann", 0));
    room = unwrap(pick(room, "Bob", 2));
    room = unwrap(close(room));
    expect(room.phase).toBe("reveal");
    expect(room.players.map((p) => [p.id, p.score, p.gain])).toEqual([["Ann", 1000, 1000], ["Bob", -200, -200], ["Cy", 0, 0]]);
    expect(errorOf(pick(room, "Cy", 0))).toMatch(/closed/);
  });

  it("moves question by question to the podium, clearing picks", () => {
    let room = unwrap(start(withPlayers("Ann")));
    room = unwrap(close(unwrap(pick(room, "Ann", 0))));
    expect(errorOf(close(room))).toMatch(/no open question/);
    room = unwrap(next(room));
    expect([room.phase, room.index, room.players[0]?.pick, room.players[0]?.gain]).toEqual(["question", 1, null, 0]);
    room = unwrap(close(unwrap(pick(room, "Ann", 1))));
    room = unwrap(next(room));
    expect(room.phase).toBe("podium");
    expect(room.players[0]?.score).toBe(1500);
    expect(errorOf(next(room))).toMatch(/Close the question/);
  });

  it("can end from any phase", () => {
    expect(unwrap(end(createRoom(quiz))).phase).toBe("ended");
    expect(unwrap(end(unwrap(start(withPlayers("Ann"))))).phase).toBe("ended");
  });

  it("rejects options that don't exist", () => {
    const room = unwrap(start(withPlayers("Ann")));
    expect(errorOf(pick(room, "Ann", 3))).toMatch(/No such option/);
    expect(errorOf(pick(room, "Ann", 1.5))).toMatch(/No such option/);
    expect(errorOf(pick(room, "ghost", 0))).toMatch(/not in this game/);
  });
});

describe("join", () => {
  it("keeps nicknames unique ignoring case, and trims them", () => {
    const room = withPlayers("Ann");
    expect(errorOf(join(room, { id: "2", nickname: " ann ", avatar: "b" }))).toMatch(/nickname is taken/);
    expect(unwrap(join(room, { id: "2", nickname: "  Bo  ", avatar: "b" })).players[1]?.nickname).toBe("Bo");
  });

  it("checks nickname length, avatar uniqueness and the player cap", () => {
    const room = withPlayers("Ann");
    expect(errorOf(join(room, { id: "2", nickname: "   ", avatar: "b" }))).toMatch(/1 to 20/);
    expect(errorOf(join(room, { id: "2", nickname: "x".repeat(21), avatar: "b" }))).toMatch(/1 to 20/);
    expect(errorOf(join(room, { id: "2", nickname: "Bo", avatar: "a0" }))).toMatch(/avatar is taken/);
    const full = withPlayers(...Array.from({ length: MAX_PLAYERS }, (_, i) => `P${i}`));
    expect(errorOf(join(full, { id: "x", nickname: "X", avatar: "z" }))).toMatch(/full/);
  });
});

describe("standings", () => {
  it("shares ranks on ties, orders ties by nickname and records the previous rank", () => {
    let room = unwrap(start(withPlayers("dave", "Bea", "Al", "Cem")));
    room = unwrap(pick(room, "dave", 0));
    room = unwrap(pick(room, "Bea", 1));
    room = unwrap(pick(room, "Cem", 1));
    room = unwrap(close(room)); // dave 1000, Bea 250, Cem 250, Al 0
    room = unwrap(next(room));
    room = unwrap(pick(room, "Al", 1));
    room = unwrap(pick(room, "Bea", 1));
    room = unwrap(close(room)); // Bea 750, Al 500, dave 1000, Cem 250
    expect(standings(room.players).map((s) => [s.nickname, s.score, s.rank, s.prevRank])).toEqual([
      ["dave", 1000, 1, 1],
      ["Bea", 750, 2, 2],
      ["Al", 500, 3, 4],
      ["Cem", 250, 4, 2],
    ]);
  });

  it("lists equal scores alphabetically with the same rank", () => {
    const room = withPlayers("Zoe", "amy", "Max");
    expect(standings(room.players).map((s) => [s.nickname, s.rank])).toEqual([["amy", 1], ["Max", 1], ["Zoe", 1]]);
  });
});
