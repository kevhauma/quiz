import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";

// A throwaway database: env.ts reads DATA_DIR when first imported.
process.env.DATA_DIR = mkdtempSync(join(tmpdir(), "quiz-test-"));
const { db } = await import("./db.ts");
const { cleanupImages, imageDir } = await import("./images.ts");

const file = (c: string) => `${c.repeat(64)}.png`;
const src = (c: string) => `/images/${file(c)}`;

test("cleanupImages keeps pictures a quiz, a running room or a fresh upload uses, and deletes the rest", () => {
  mkdirSync(imageDir, { recursive: true });
  const { lastInsertRowid: owner } = db().prepare("insert into users (discord_id, display_name, created_at) values ('1', 'Ann', 0)").run();
  db().prepare("insert into quizzes (owner_id, title, questions, updated_at) values (?, 'Q', ?, 0)").run(owner, JSON.stringify([{ image: { src: src("a") } }]));
  const old = Date.now() - 2 * 24 * 60 * 60 * 1000;
  for (const [c, at] of [["a", old], ["b", old], ["c", old], ["d", Date.now()]] as const) {
    writeFileSync(join(imageDir, file(c)), "");
    db().prepare("insert into images (owner_id, file, created_at) values (?, ?, ?)").run(owner, file(c), at);
  }

  cleanupImages(Number(owner), JSON.stringify({ questions: [{ image: { src: src("c") } }] }));

  expect(db().prepare("select file from images order by file").pluck().all()).toEqual([file("a"), file("c"), file("d")]);
  expect(["a", "b", "c", "d"].map((c) => existsSync(join(imageDir, file(c))))).toEqual([true, false, true, true]);
});
