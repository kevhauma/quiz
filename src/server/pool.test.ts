import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";

// A throwaway database: env.ts reads DATA_DIR when first imported.
process.env.DATA_DIR = mkdtempSync(join(tmpdir(), "quiz-test-"));
const { db } = await import("./db.ts");
const { cleanupImages, imageDir, ownImages, sweepImages } = await import("./images.ts");
const { PoolInput, searchPool, toQuizQuestion } = await import("./pool.ts");

const file = (c: string) => `${c.repeat(64)}.png`;
const options = [{ text: "Paris", answer: "right" as const }, { text: "Lyon" }];

const addUser = (name: string) => Number(db().prepare("insert into users (discord_id, display_name, created_at) values (?, ?, 0)").run(name, name).lastInsertRowid);
const addPool = (submitter: number, status: string, question: object, tags: string[] = [], at = 0) =>
  db().prepare("insert into pool_questions (submitter_id, question, tags, status, created_at) values (?, ?, ?, ?, ?)").run(submitter, JSON.stringify(question), JSON.stringify(tags), status, at);

test("PoolInput keeps only the content, and lowercases and dedupes tags", () => {
  const parsed = PoolInput.parse({ text: "Capital?", options, timer: 30, shuffle: true, tags: [" Geo ", "geo", "Cities"] });
  expect(parsed).toEqual({ text: "Capital?", options, tags: ["geo", "cities"] });
  expect(PoolInput.safeParse({ text: "?", options, tags: ["a", "b", "c", "d", "e", "f"] }).success).toBe(false);
  expect(PoolInput.safeParse({ text: "?", options, tags: [""] }).success).toBe(false);
});

test("PoolInput needs a right option and drops points; a picked copy scores right 1000, partly right 500, wrong 0", () => {
  expect(PoolInput.safeParse({ text: "?", options: [{ text: "a", answer: "partial" }, { text: "b" }] }).success).toBe(false);
  const parsed = PoolInput.parse({ text: "?", options: [{ text: "a", answer: "right", points: 7 }, { text: "b", answer: "partial" }, { text: "c" }] });
  expect(parsed.options).toEqual([{ text: "a", answer: "right" }, { text: "b", answer: "partial" }, { text: "c" }]);
  expect(toQuizQuestion(parsed).options).toEqual([{ text: "a", points: 1000 }, { text: "b", points: 500 }, { text: "c", points: 0 }]);
});

test("searchPool finds approved questions by text, option or tag, newest first, and credits a deleted submitter as null", () => {
  const ann = addUser("Ann");
  const bob = addUser("Bob");
  addPool(ann, "approved", { text: "Capital of France?", options }, ["geo"], 1);
  addPool(bob, "approved", { text: "Largest planet?", options: [{ text: "Jupiter", answer: "right" }, { text: "Mars" }] }, ["space"], 2);
  addPool(ann, "pending", { text: "Capital of Spain?", options }, ["geo"], 3);

  expect(searchPool("", "").map((e) => e.question.text)).toEqual(["Largest planet?", "Capital of France?"]);
  expect(searchPool("CAPITAL", "").map((e) => e.question.text)).toEqual(["Capital of France?"]);
  expect(searchPool("jupiter", "").map((e) => e.submitter)).toEqual(["Bob"]);
  expect(searchPool("", "geo").map((e) => e.question.text)).toEqual(["Capital of France?"]);

  db().prepare("delete from users where id = ?").run(bob);
  expect(searchPool("jupiter", "").map((e) => e.submitter)).toEqual([null]);
});

test("pool pictures survive the submitter's cleanup and account, and a picker owns their copy's picture", () => {
  mkdirSync(imageDir, { recursive: true });
  const cara = addUser("Cara");
  const dan = addUser("Dan");
  const old = Date.now() - 2 * 24 * 60 * 60 * 1000;
  writeFileSync(join(imageDir, file("e")), "");
  db().prepare("insert into images (owner_id, file, created_at) values (?, ?, ?)").run(cara, file("e"), old);
  const question = { text: "Whose painting?", options, image: { src: `/images/${file("e")}` } };
  addPool(cara, "approved", question);

  cleanupImages(cara);
  expect(db().prepare("select owner_id from images where file = ?").pluck().all(file("e"))).toEqual([cara]);

  ownImages(dan, JSON.stringify(question));
  db().prepare("delete from users where id = ?").run(cara);
  sweepImages();
  expect(db().prepare("select owner_id from images where file = ?").pluck().all(file("e"))).toEqual([dan]);

  db().prepare("delete from images").run();
  sweepImages();
  expect(existsSync(join(imageDir, file("e")))).toBe(true);

  db().prepare("delete from pool_questions").run();
  sweepImages();
  expect(existsSync(join(imageDir, file("e")))).toBe(false);
});
