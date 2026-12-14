// Question pictures. Uploads are stored by content hash in DATA_DIR/images and served from /images. Accepted risk
// (PLAN § Pictures): up to 80 MB per upload and no per-user cap, so any user can fill the disk.
import { createHash } from "node:crypto";
import { readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import express, { Router, type RequestHandler } from "express";
import { currentUser, requireUser } from "./auth.ts";
import { db } from "./db.ts";
import { config } from "./env.ts";

export const imageDir = join(config.dataDir, "images");
const MAX_BYTES = 80 * 1024 * 1024;
const EXTENSIONS = "png|jpg|gif|webp|avif";
export const LOCAL_IMAGE = new RegExp(`^/images/[0-9a-f]{64}\.(?:${EXTENSIONS})$`);
const IMAGE_FILES = new RegExp(`/images/([0-9a-f]{64}\.(?:${EXTENSIONS}))`, "g");

// The type comes from the file's first bytes, never its name. SVG is not on the list: it can carry scripts.
export const sniff = (b: Buffer): string | null =>
  b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? "png"
  : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? "jpg"
  : /^GIF8[79]a$/.test(b.toString("latin1", 0, 6)) ? "gif"
  : b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP" ? "webp"
  : b.toString("latin1", 4, 8) === "ftyp" && /^avi[fs]$/.test(b.toString("latin1", 8, 12)) ? "avif"
  : null;

const filesIn = (texts: string[]) => texts.flatMap((text) => [...text.matchAll(IMAGE_FILES)].map((m) => m[1]!));

// Removes the files no account owns and no pool question points to (after a cleanup, or after an account is deleted).
// The pool keeps an approved question's picture after its submitter's account is gone.
export const sweepImages = () => {
  const pool = db().prepare("select question from pool_questions").pluck().all() as string[];
  const owned = new Set([...(db().prepare("select distinct file from images").pluck().all() as string[]), ...filesIn(pool)]);
  readdirSync(imageDir)
    .filter((file) => !owned.has(file))
    .forEach((file) => unlinkSync(join(imageDir, file)));
};

// Uploads younger than this are kept: they may sit in an editor tab that hasn't saved yet.
const UNSAVED_GRACE_MS = 24 * 60 * 60 * 1000;

// On every quiz save or delete: drops the owner's pictures that none of their quizzes, saved results, pool submissions
// or running room (`live`, its quiz as JSON) point to.
export const cleanupImages = (ownerId: number, live = "") => {
  const texts = db()
    .prepare("select questions from quizzes where owner_id = ? union all select quiz from results where owner_id = ? union all select question from pool_questions where submitter_id = ?")
    .pluck()
    .all(ownerId, ownerId, ownerId) as string[];
  const used = new Set(filesIn([...texts, live]));
  const remove = db().prepare("delete from images where owner_id = ? and file = ?");
  (db().prepare("select file from images where owner_id = ? and created_at < ?").pluck().all(ownerId, Date.now() - UNSAVED_GRACE_MS) as string[])
    .filter((file) => !used.has(file))
    .forEach((file) => remove.run(ownerId, file));
  sweepImages();
};

const own = (ownerId: number, file: string) =>
  db().prepare("insert into images (owner_id, file, created_at) values (?, ?, ?) on conflict do update set created_at = excluded.created_at").run(ownerId, file, Date.now());

// Makes the owner own every uploaded picture in `text` (a question as JSON), as if they had uploaded it, so their copy
// keeps it after the original is gone.
export const ownImages = (ownerId: number, text: string) => filesIn([text]).forEach((file) => own(ownerId, file));

// One upload at a time per user: express.raw holds each one in memory, so parallel uploads could use up the RAM.
const uploading = new Set<number>();
const oneAtATime: RequestHandler = (_req, res, next) => {
  const id = currentUser(res).id;
  if (uploading.has(id)) return void res.status(429).json({ error: "Wait for your other upload to finish." });
  uploading.add(id);
  res.on("close", () => uploading.delete(id));
  next();
};

export const imageRouter = Router();

imageRouter.post("/api/images", requireUser, oneAtATime, express.raw({ type: () => true, limit: MAX_BYTES }), (req, res) => {
  const body: unknown = req.body;
  const ext = Buffer.isBuffer(body) ? sniff(body) : null;
  if (!Buffer.isBuffer(body) || !ext) return void res.status(400).json({ error: "Upload a PNG, JPEG, GIF, WebP or AVIF picture." });
  const file = `${createHash("sha256").update(body).digest("hex")}.${ext}`;
  try {
    writeFileSync(join(imageDir, file), body, { flag: "wx" });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  own(currentUser(res).id, file);
  res.status(201).json({ src: `/images/${file}` });
});
