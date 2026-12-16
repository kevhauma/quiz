import { describe, expect, it } from "vitest";
import { DEFAULT_FREE, DEFAULT_SETTINGS, type ChoiceQuestion, type FreeQuestion, type Quiz, type Settings } from "../../shared/protocol.ts";
import { answer, autoCloseAt, close, createRoom, join, MAX_PLAYERS, judge, next, pick, standings, start, vote, voteCap, type Result, type Room } from "./room.ts";

const quiz: Quiz = {
  title: "Test",
  settings: DEFAULT_SETTINGS,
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
const withSettings = (room: Room, settings: Partial<Settings>, timers: (number | null | undefined)[] = []): Room => ({
  ...room,
  quiz: { ...room.quiz, settings: { ...room.quiz.settings, ...settings }, questions: room.quiz.questions.map((q, i) => ({ ...q, timer: timers[i] })) },
});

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

describe("timer", () => {
  it("starts each question's timer from the quiz default or the question's override", () => {
    const room = withSettings(withPlayers("Ann"), { timer: 20 }, [undefined, null]);
    const first = unwrap(start(room, 1000));
    expect(first.deadline).toBe(21000);
    const second = unwrap(next(unwrap(close(first)), 5000));
    expect(second.deadline).toBeNull();
    const custom = unwrap(start(withSettings(withPlayers("Ann"), { timer: null }, [45]), 0));
    expect(custom.deadline).toBe(45000);
  });

  it("closes at the deadline only with close-when-time-runs-out on", () => {
    const room = withSettings(withPlayers("Ann"), { timer: 10 });
    expect(autoCloseAt(unwrap(start(room, 0)))).toBe(10000);
    expect(autoCloseAt(unwrap(start(withSettings(room, { closeOnTimeout: false }), 0)))).toBeNull();
  });

  it("counts down 3 s once everyone has answered, and later changes don't restart it", () => {
    let room = unwrap(start(withSettings(withPlayers("Ann", "Bob"), { closeOnAllAnswered: true }), 0));
    room = unwrap(pick(room, "Ann", 0, 100));
    expect(autoCloseAt(room)).toBeNull();
    room = unwrap(pick(room, "Bob", 1, 200));
    expect(autoCloseAt(room)).toBe(3200);
    room = unwrap(pick(room, "Bob", 0, 1500));
    expect(autoCloseAt(room)).toBe(3200);
    expect(autoCloseAt(unwrap(close(room)))).toBeNull();
  });

  it("closes at whichever comes first when both toggles are on", () => {
    let room = unwrap(start(withSettings(withPlayers("Ann"), { timer: 10, closeOnAllAnswered: true }), 0));
    room = unwrap(pick(room, "Ann", 0, 8000));
    expect(autoCloseAt(room)).toBe(10000);
    room = unwrap(start(withSettings(withPlayers("Ann"), { timer: 10, closeOnAllAnswered: true }), 0));
    expect(autoCloseAt(unwrap(pick(room, "Ann", 0, 1000)))).toBe(4000);
  });
});

describe("standings checkpoints", () => {
  const play = (room: Room, picks: Record<string, number>) =>
    unwrap(close(Object.entries(picks).reduce((r, [id, option]) => unwrap(pick(r, id, option)), room)));
  const threeQuestions = (room: Room, settings: Partial<Settings>, after: number[]): Room => ({
    ...room,
    quiz: {
      ...room.quiz,
      settings: { ...room.quiz.settings, ...settings },
      questions: [0, 1, 2].map((i) => ({ ...quiz.questions[0]!, text: `Q${i + 1}`, standingsAfter: after.includes(i) })),
    },
  });

  it("goes reveal → standings → next question after a checkpoint, and never after the last question", () => {
    let room = unwrap(start(threeQuestions(withPlayers("Ann"), {}, [0, 2])));
    room = unwrap(next(play(room, { Ann: 0 })));
    expect([room.phase, room.index]).toEqual(["standings", 0]);
    expect(errorOf(close(room))).toMatch(/no open question/);
    room = unwrap(next(room));
    expect([room.phase, room.index]).toEqual(["question", 1]);
    room = unwrap(next(play(room, { Ann: 0 })));
    expect([room.phase, room.index]).toEqual(["question", 2]);
    room = unwrap(next(play(room, { Ann: 0 })));
    expect(room.phase).toBe("podium");
  });

  it("with the board hidden, counts +N and ▲/▼ from the last standings shown", () => {
    let room = unwrap(start(threeQuestions(withPlayers("Ann", "Bob"), { hideStandings: true }, [1])));
    room = unwrap(next(play(room, { Bob: 0 }))); // Bob 1000, Ann 0
    room = play(room, { Ann: 0, Bob: 2 }); // Ann 1000, Bob 800
    room = unwrap(next(room));
    expect(room.phase).toBe("standings");
    expect(standings(room.players).map((s) => [s.nickname, s.score, s.gain, s.rank, s.prevRank])).toEqual([
      ["Ann", 1000, 1000, 1, 1],
      ["Bob", 800, 800, 2, 1],
    ]);
    room = play(unwrap(next(room)), { Bob: 0 }); // Ann 1000, Bob 1800
    expect(standings(room.players).map((s) => [s.nickname, s.gain, s.prevRank])).toEqual([["Bob", 1000, 2], ["Ann", 0, 1]]);
  });

  it("with the board shown, the checkpoint repeats the reveal's +N", () => {
    let room = unwrap(start(threeQuestions(withPlayers("Ann"), {}, [0])));
    room = unwrap(next(play(room, { Ann: 1 })));
    expect(standings(room.players)[0]?.gain).toBe(250);
  });
});

describe("pictures", () => {
  it("opens a picture question with its picture step: answers closed and no timer until Next", () => {
    const base = withSettings(withPlayers("Ann"), { timer: 20 });
    const room0 = { ...base, quiz: { ...base.quiz, questions: base.quiz.questions.map((q, i) => (i === 1 ? { ...q, image: { src: "https://example.com/a.png" } } : q)) } };
    let room = unwrap(start(room0, 0));
    expect(room.phase).toBe("question");
    room = unwrap(next(unwrap(close(room)), 1000));
    expect([room.phase, room.index, room.deadline]).toEqual(["picture", 1, null]);
    expect(errorOf(pick(room, "Ann", 0))).toMatch(/closed/);
    expect(autoCloseAt(room)).toBeNull();
    room = unwrap(next(room, 5000));
    expect([room.phase, room.index, room.deadline]).toEqual(["question", 1, 25000]);
  });
});

describe("shuffle", () => {
  const options = ["A", "B", "C", "D"].map((text, i) => ({ text, points: i }));
  const optionsOf = (room: Room) => (room.quiz.questions[0] as ChoiceQuestion).options;
  const order = (room: Room) => optionsOf(room).map((o) => o.text).join("");

  it("keeps the order unless the question shuffles", () => {
    expect(order(createRoom({ ...quiz, questions: [{ text: "Q", options }] }))).toBe("ABCD");
  });

  it("reorders the options, keeping each option's points", () => {
    const question: ChoiceQuestion = { text: "Q", options, shuffle: true };
    const shuffling: Quiz = { ...quiz, questions: [question] };
    const rooms = Array.from({ length: 50 }, () => createRoom(shuffling));
    expect(rooms.some((room) => order(room) !== "ABCD")).toBe(true);
    for (const room of rooms) expect(optionsOf(room).toSorted((a, b) => a.points - b.points)).toEqual(options);
    expect(question.options).toBe(options);
  });
});

describe("free answer", () => {
  const freeQuiz = (free: Partial<FreeQuestion> = {}): Quiz => ({
    ...quiz,
    questions: [{ type: "free", text: "Name a fruit", ...DEFAULT_FREE, prizes: [...DEFAULT_FREE.prizes], ...free }, quiz.questions[1]!],
  });
  const playing = (free: Partial<FreeQuestion> = {}, ...names: string[]) =>
    unwrap(start(names.reduce((room, name, i) => unwrap(join(room, { id: name, nickname: name, avatar: `a${i}` })), createRoom(freeQuiz(free)))));
  const answered = (room: Room, answers: Record<string, string>) =>
    unwrap(close(Object.entries(answers).reduce((r, [id, text]) => unwrap(answer(r, id, text)), room)));
  const indexOf = (room: Room, playerId: string) => room.answers.findIndex((a) => a.playerId === playerId);

  it("takes the last trimmed answer, treats blank as none and caps the length", () => {
    let room = playing({}, "Ann", "Bob");
    room = unwrap(answer(room, "Ann", "  pear "));
    expect(room.players[0]?.answer).toBe("pear");
    room = unwrap(answer(room, "Ann", "   "));
    expect(room.players[0]?.answer).toBeNull();
    expect(errorOf(answer(room, "Ann", "x".repeat(81)))).toMatch(/80/);
    expect(errorOf(pick(room, "Ann", 0))).toMatch(/Type your answer/);
  });

  it("starts the closing countdown once everyone has answered", () => {
    let room = unwrap(start(withSettings({ ...createRoom(freeQuiz()), players: withPlayers("Ann").players }, { closeOnAllAnswered: true }), 0));
    room = unwrap(answer(room, "Ann", "pear", 500));
    expect(autoCloseAt(room)).toBe(3500);
  });

  it("closes to the vote, or with no answers straight to the reveal", () => {
    const room = answered(playing({}, "Ann", "Bob", "Cy"), { Ann: "pear", Bob: "fig" });
    expect(room.phase).toBe("vote");
    expect(room.answers.map((a) => a.text).toSorted()).toEqual(["fig", "pear"]);
    const empty = answered(playing({}, "Ann"), {});
    expect([empty.phase, empty.answers]).toEqual(["reveal", []]);
  });

  it("votes: never your own, one per answer, toggled, capped, and a single vote moves", () => {
    let room = answered(playing({}, "Ann", "Bob", "Cy"), { Ann: "pear", Bob: "fig" });
    expect(errorOf(vote(room, "Ann", indexOf(room, "Ann")))).toMatch(/own answer/);
    room = unwrap(vote(room, "Cy", indexOf(room, "Ann")));
    room = unwrap(vote(room, "Cy", indexOf(room, "Bob")));
    expect(room.answers.map((a) => [a.playerId, a.voters])).toContainEqual(["Bob", ["Cy"]]);
    expect(room.answers.map((a) => [a.playerId, a.voters])).toContainEqual(["Ann", []]);
    room = unwrap(vote(room, "Cy", indexOf(room, "Bob")));
    expect(room.answers.every((a) => a.voters.length === 0)).toBe(true);
    expect(errorOf(vote(room, "Cy", 5))).toMatch(/No such answer/);
  });

  it("with one vote per prize, caps at the other answers and refuses past the cap", () => {
    let room = answered(playing({ votes: "prizes", prizes: [3, 2] }, "Ann", "Bob", "Cy", "Di"), { Ann: "a", Bob: "b", Cy: "c" });
    expect([voteCap(room, "Ann"), voteCap(room, "Di")]).toEqual([2, 2]);
    room = unwrap(vote(room, "Di", indexOf(room, "Ann")));
    room = unwrap(vote(room, "Di", indexOf(room, "Bob")));
    expect(errorOf(vote(room, "Di", indexOf(room, "Cy")))).toMatch(/used all/);
    const two = answered(playing({ votes: "prizes", prizes: [3, 2, 1] }, "Ann", "Bob"), { Ann: "a", Bob: "b" });
    expect(voteCap(two, "Ann")).toBe(1);
  });

  it("judge steps through the free places, the penalty and back, and confirm scores places and penalties", () => {
    let room = answered(playing({ prizes: [3, 2] }, "Ann", "Bob", "Cy", "Di"), { Ann: "a", Bob: "b", Cy: "c", Di: "d" });
    const stateOf = (id: string) => {
      const a = room.answers[indexOf(room, id)]!;
      return a.penalised ? "x" : a.place;
    };
    room = unwrap(judge(room, indexOf(room, "Bob")));
    room = unwrap(judge(room, indexOf(room, "Ann")));
    expect([stateOf("Bob"), stateOf("Ann")]).toEqual([0, 1]);
    room = unwrap(judge(room, indexOf(room, "Ann")));
    expect(stateOf("Ann")).toBe("x");
    room = unwrap(judge(room, indexOf(room, "Ann")));
    expect(stateOf("Ann")).toBe(null);
    room = unwrap(judge(room, indexOf(room, "Bob")));
    room = unwrap(judge(room, indexOf(room, "Cy")));
    expect([stateOf("Bob"), stateOf("Cy")]).toEqual([1, 0]);
    room = unwrap(judge(room, indexOf(room, "Di")));
    expect(stateOf("Di")).toBe("x");
    room = unwrap(next(room));
    expect(room.phase).toBe("reveal");
    expect(room.players.map((p) => [p.id, p.gain, p.score])).toEqual([["Ann", 0, 0], ["Bob", 2, 2], ["Cy", 3, 3], ["Di", -2, -2]]);
  });

  it("without a penalty, judge goes from the last free place back to nothing", () => {
    let room = answered(playing({ prizes: [3], penalty: 0 }, "Ann", "Bob"), { Ann: "a", Bob: "b" });
    room = unwrap(judge(room, 0));
    room = unwrap(judge(room, 0));
    expect(room.answers[0]).toMatchObject({ place: null, penalised: false });
  });

  it("a penalised answer can still be voted for and keeps its votes", () => {
    let room = answered(playing({}, "Ann", "Bob", "Cy"), { Ann: "a", Bob: "b" });
    room = unwrap(judge(room, indexOf(room, "Ann")));
    room = unwrap(judge(room, indexOf(room, "Ann")));
    room = unwrap(judge(room, indexOf(room, "Ann")));
    room = unwrap(judge(room, indexOf(room, "Ann")));
    expect(room.answers[indexOf(room, "Ann")]?.penalised).toBe(true);
    room = unwrap(vote(room, "Cy", indexOf(room, "Ann")));
    room = unwrap(vote(room, "Cy", indexOf(room, "Bob")));
    expect(room.answers[indexOf(room, "Bob")]?.voters).toEqual(["Cy"]);
    room = unwrap(vote(room, "Cy", indexOf(room, "Ann")));
    expect(room.answers[indexOf(room, "Ann")]).toMatchObject({ penalised: true, voters: ["Cy"] });
  });

  it("clears answers for the next question", () => {
    let room = answered(playing({}, "Ann", "Bob"), { Ann: "a" });
    room = unwrap(next(unwrap(next(room))));
    expect([room.phase, room.index, room.answers, room.players[0]?.answer]).toEqual(["question", 1, [], null]);
    expect(errorOf(vote(room, "Bob", 0))).toMatch(/closed/);
  });
});
