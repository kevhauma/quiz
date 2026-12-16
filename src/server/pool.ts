// The public question pool (documentation/public-pool/plan.md): logged-in users submit questions, the admin reviews
// them, and any quizmaster copies approved ones into their own quizzes.
import { Router } from "express";
import { z } from "zod";
import { currentUser, requireAdmin, requireUser } from "./auth.ts";
import { db } from "./db.ts";
import { MAX_TAGS, POOL_POINTS, type ChoiceQuestion, type PoolQuestion } from "../shared/protocol.ts";
import { ownImages, sweepImages } from "./images.ts";
import { cleanup, invalid, parseId, ChoiceQuestionInput } from "./quizzes.ts";
import { createLimiter } from "./rate-limit.ts";

// A pool question is a quiz question's content only: no play settings, which a picked copy takes from its quiz, and
// options marked right or partly right instead of points.
export const PoolInput = z.object({
  text: ChoiceQuestionInput.shape.text,
  options: z
    .array(z.object({ text: ChoiceQuestionInput.shape.options.element.shape.text, answer: z.enum(["right", "partial"]).optional() }))
    .min(2, "A question needs at least 2 options.")
    .max(16, "A question can have at most 16 options.")
    .refine((options) => options.some((option) => option.answer === "right"), "Mark at least one option right."),
  image: ChoiceQuestionInput.shape.image,
  tags: z
    .array(z.string().trim().toLowerCase().min(1, "Tags can't be empty.").max(30, "Keep tags to 30 characters."))
    .max(MAX_TAGS, `Use at most ${MAX_TAGS} tags.`)
    .transform((tags) => [...new Set(tags)])
    .default([]),
});

export const toQuizQuestion = (question: PoolQuestion): ChoiceQuestion => ({
  ...question,
  options: question.options.map(({ text, answer }) => ({ text, points: answer ? POOL_POINTS[answer] : 0 })),
});

const Rejection = z.object({ reason: z.string().trim().min(1, "Give a reason.").max(300, "Keep the reason to 300 characters.") });

type Row = { id: number; question: string; tags: string; submitter: string | null; status: string; reason: string | null; createdAt: number };
const toEntry = ({ question, tags, ...rest }: Row) => ({ ...rest, question: JSON.parse(question), tags: JSON.parse(tags) as string[] });

// The submitter's name is read from users, never copied into the row, so it is gone with the account.
const SELECT = `select p.id, p.question, p.tags, u.display_name as submitter, p.status, p.reason, p.created_at as createdAt
  from pool_questions p left join users u on u.id = p.submitter_id`;

// q: part of the question or of an option, any case; tag: one exact tag. shortcut: the newest 100, page when the pool outgrows it.
export const searchPool = (q: string, tag: string) => {
  const rows = db()
    .prepare(
      `${SELECT}
       where p.status = 'approved'
         and (@q = '' or instr(lower(p.question ->> '$.text'), lower(@q)) > 0
              or exists (select 1 from json_each(p.question, '$.options') o where instr(lower(o.value ->> '$.text'), lower(@q)) > 0))
         and (@tag = '' or exists (select 1 from json_each(p.tags) t where t.value = @tag))
       order by p.created_at desc, p.id desc limit 100`,
    )
    .all({ q, tag }) as Row[];
  return rows.map(toEntry);
};

// Every status, newest first: the submitter's own list and the admin's view of a user.
export const submissionsBy = (userId: number) => {
  const rows = db().prepare(`${SELECT} where p.submitter_id = ? order by p.created_at desc, p.id desc`).all(userId) as Row[];
  return rows.map(toEntry);
};

const queryText = (value: unknown) => (typeof value === "string" ? value.trim() : "");

const submits = createLimiter(30, 60 * 60 * 1000);

export const poolRouter = Router();
poolRouter.use("/api/pool", requireUser);
poolRouter.use("/api/admin/pool", requireAdmin);

poolRouter.get("/api/pool", (req, res) => {
  const q = queryText(req.query.q);
  const tag = queryText(req.query.tag).toLowerCase();
  res.json(searchPool(q, tag));
});

poolRouter.get("/api/pool/tags", (_req, res) => {
  res.json(db().prepare("select distinct t.value from pool_questions p, json_each(p.tags) t where p.status = 'approved' order by t.value").pluck().all());
});

poolRouter.post("/api/pool", (req, res) => {
  const user = currentUser(res);
  const key = `${user.id}`;
  if (submits.blocked(key)) return void res.status(429).json({ error: "You've sent a lot of questions. Try again in an hour." });
  const parsed = PoolInput.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json(invalid(parsed.error));
  submits.hit(key);
  const { tags, ...question } = parsed.data;
  const { lastInsertRowid } = db()
    .prepare("insert into pool_questions (submitter_id, question, tags, status, created_at) values (?, ?, ?, 'pending', ?)")
    .run(user.id, JSON.stringify(question), JSON.stringify(tags), Date.now());
  res.status(201).json({ id: Number(lastInsertRowid) });
});

poolRouter.get("/api/pool/mine", (_req, res) => {
  const submissions = submissionsBy(currentUser(res).id);
  res.json(submissions);
});

// Only a rejected submission can be dismissed: a pending or approved one is donated.
poolRouter.delete("/api/pool/mine/:id", (req, res) => {
  const user = currentUser(res);
  db().prepare("delete from pool_questions where id = ? and submitter_id = ? and status = 'rejected'").run(parseId(req.params.id), user.id);
  cleanup(user.id);
  res.sendStatus(204);
});

// The editor appends the returned quiz question as an independent copy; its pictures become the picker's own.
poolRouter.post("/api/pool/:id/pick", (req, res) => {
  const question = db().prepare("select question from pool_questions where id = ? and status = 'approved'").pluck().get(parseId(req.params.id)) as string | undefined;
  if (!question) return void res.status(404).json({ error: "That question isn't in the pool any more." });
  ownImages(currentUser(res).id, question);
  const picked = toQuizQuestion(JSON.parse(question));
  res.json(picked);
});

poolRouter.get("/api/admin/pool", (_req, res) => {
  const rows = db().prepare(`${SELECT} where p.status = 'pending' order by p.created_at, p.id`).all() as Row[];
  res.json(rows.map(toEntry));
});

// Approves with the admin's edits, if any.
poolRouter.post("/api/admin/pool/:id/approve", (req, res) => {
  const parsed = PoolInput.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json(invalid(parsed.error));
  const { tags, ...question } = parsed.data;
  const { changes } = db()
    .prepare("update pool_questions set question = ?, tags = ?, status = 'approved' where id = ? and status = 'pending'")
    .run(JSON.stringify(question), JSON.stringify(tags), parseId(req.params.id));
  if (!changes) return void res.status(404).json({ error: "That question isn't waiting for review." });
  res.sendStatus(204);
});

poolRouter.post("/api/admin/pool/:id/reject", (req, res) => {
  const parsed = Rejection.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json(invalid(parsed.error));
  const { changes } = db().prepare("update pool_questions set status = 'rejected', reason = ? where id = ? and status = 'pending'").run(parsed.data.reason, parseId(req.params.id));
  if (!changes) return void res.status(404).json({ error: "That question isn't waiting for review." });
  res.sendStatus(204);
});

// Copies already in quizzes stay: they are independent, and their pictures belong to the quizmasters who picked them.
poolRouter.delete("/api/admin/pool/:id", (req, res) => {
  db().prepare("delete from pool_questions where id = ?").run(parseId(req.params.id));
  sweepImages();
  res.sendStatus(204);
});
