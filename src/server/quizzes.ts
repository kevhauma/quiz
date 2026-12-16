// Quiz CRUD. Every quiz is private to its owner; validation runs on Save (PLAN § Validation).
import { Router } from "express";
import { z } from "zod";
import { currentUser, requireUser } from "./auth.ts";
import { db } from "./db.ts";
import { cleanupImages, LOCAL_IMAGE } from "./images.ts";
import { liveFor } from "./rooms.ts";
import { DEFAULT_SETTINGS, MAX_REACTION_LENGTH, MAX_REACTIONS, type Quiz } from "../shared/protocol.ts";

const MAX_QUIZZES = 100;

// An uploaded picture's path, or an http(s) link.
const imageUrl = z
  .string()
  .max(2000, "Keep picture links to 2000 characters.")
  .refine((v) => LOCAL_IMAGE.test(v) || (/^https?:\/\/\S+$/i.test(v) && URL.canParse(v)), "Use an uploaded picture or an http(s) link.");

// One emoji is one character (grapheme), however many code points it is made of.
const graphemes = new Intl.Segmenter();
const reaction = z
  .string()
  .max(MAX_REACTION_LENGTH, "Use one emoji per reaction.")
  .refine((r) => [...graphemes.segment(r)].length === 1, "Use one emoji per reaction.");

const seconds = z.number().int("Use whole seconds.").min(10, "A timer runs at least 10 seconds.").max(600, "A timer runs at most 600 seconds.");

const questionBase = {
  text: z.string().trim().min(1, "Write the question.").max(300, "Keep the question to 300 characters."),
  timer: seconds.nullable().optional(),
  standingsAfter: z.boolean().optional(),
  image: z.object({ src: imageUrl, small: imageUrl.optional() }).optional(),
};

export const ChoiceQuestionInput = z.object({
  ...questionBase,
  type: z.literal("choice").optional(),
  options: z
    .array(
      z.object({
        text: z.string().trim().min(1, "Write the option.").max(100, "Keep options to 100 characters."),
        points: z.number().int("Points must be a whole number.").min(-1000, "Points go down to −1000.").max(1000, "Points go up to 1000."),
      }),
    )
    .min(2, "A question needs at least 2 options.")
    .max(16, "A question can have at most 16 options."),
  reveal: z.enum(["avatars", "bars"]).optional(),
  shuffle: z.boolean().optional(),
});

const wholePoints = z.number().int("Points must be a whole number.").min(0, "Points go down to 0.").max(1000, "Points go up to 1000.");

const FreeQuestionInput = z.object({
  ...questionBase,
  type: z.literal("free"),
  prizes: z.array(wholePoints).min(1, "Give at least one prize.").max(16, "Give at most 16 prizes."),
  penalty: wholePoints,
  votes: z.union([z.literal(1), z.literal("prizes")]),
});

export const QuestionInput = z.discriminatedUnion("type", [ChoiceQuestionInput, FreeQuestionInput]);

export const QuizInput = z.object({
  title: z.string().trim().min(1, "Give the quiz a title.").max(100, "Keep the title to 100 characters."),
  settings: z
    .object({
      timer: seconds.nullable().default(DEFAULT_SETTINGS.timer),
      closeOnTimeout: z.boolean().default(DEFAULT_SETTINGS.closeOnTimeout),
      closeOnAllAnswered: z.boolean().default(DEFAULT_SETTINGS.closeOnAllAnswered),
      hideStandings: z.boolean().default(DEFAULT_SETTINGS.hideStandings),
      // The editor sends empty slots; they are dropped.
      reactions: z
        .array(z.string().trim())
        .max(MAX_REACTIONS, `Pick at most ${MAX_REACTIONS} reactions.`)
        .transform((r) => r.filter(Boolean))
        .pipe(z.array(reaction).refine((r) => new Set(r).size === r.length, "Pick each reaction once."))
        .default(DEFAULT_SETTINGS.reactions),
    })
    .prefault({}),
  questions: z.array(QuestionInput).min(1, "Add at least one question.").max(100, "A quiz can have at most 100 questions."),
});

type Row = { id: number; title: string; settings: string; questions: string };

export const findQuiz = (ownerId: number, id: number): (Quiz & { id: number }) | undefined => {
  const row = db().prepare("select id, title, settings, questions from quizzes where id = ? and owner_id = ?").get(id, ownerId) as Row | undefined;
  return row && { id: row.id, title: row.title, settings: { ...DEFAULT_SETTINGS, ...JSON.parse(row.settings) }, questions: JSON.parse(row.questions) };
};

// The running room plays its own copy of the quiz, which may still use pictures the saved quiz dropped.
export const cleanup = (ownerId: number) => cleanupImages(ownerId, JSON.stringify(liveFor(ownerId)?.quiz ?? ""));

// filter: a fixed SQL condition on results; values go in as parameters.
export const pastGames = (filter: string, ...params: number[]) => {
  type ResultRow = { id: number; quiz: string; standings: string; playedAt: number };
  const rows = db().prepare(`select id, quiz, standings, played_at as playedAt from results where ${filter} order by played_at desc`).all(...params) as ResultRow[];
  return rows.map((row) => ({ id: row.id, playedAt: row.playedAt, title: JSON.parse(row.quiz).title as string, standings: JSON.parse(row.standings) }));
};

export const parseId = (value: string) => (/^\d+$/.test(value) ? Number(value) : NaN);

export const invalid = (error: z.ZodError) => ({
  error: "Some fields need fixing.",
  issues: error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
});

export const quizRouter = Router();
quizRouter.use("/api/quizzes", requireUser);

quizRouter.get("/api/quizzes", (_req, res) => {
  res.json(
    db()
      .prepare("select id, title, json_array_length(questions) as questionCount, updated_at as updatedAt from quizzes where owner_id = ? order by updated_at desc")
      .all(currentUser(res).id),
  );
});

quizRouter.post("/api/quizzes", (req, res) => {
  const user = currentUser(res);
  const parsed = QuizInput.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json(invalid(parsed.error));
  const { count } = db().prepare("select count(*) as count from quizzes where owner_id = ?").get(user.id) as { count: number };
  if (count >= MAX_QUIZZES) return void res.status(400).json({ error: `You can keep at most ${MAX_QUIZZES} quizzes. Delete one first.` });
  const { lastInsertRowid } = db()
    .prepare("insert into quizzes (owner_id, title, settings, questions, updated_at) values (?, ?, ?, ?, ?)")
    .run(user.id, parsed.data.title, JSON.stringify(parsed.data.settings), JSON.stringify(parsed.data.questions), Date.now());
  cleanup(user.id);
  res.status(201).json({ id: Number(lastInsertRowid) });
});

quizRouter.get("/api/quizzes/:id", (req, res) => {
  const quiz = findQuiz(currentUser(res).id, parseId(req.params.id));
  if (!quiz) return void res.status(404).json({ error: "That quiz doesn't exist." });
  res.json(quiz);
});

quizRouter.put("/api/quizzes/:id", (req, res) => {
  const parsed = QuizInput.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json(invalid(parsed.error));
  const { changes } = db()
    .prepare("update quizzes set title = ?, settings = ?, questions = ?, updated_at = ? where id = ? and owner_id = ?")
    .run(parsed.data.title, JSON.stringify(parsed.data.settings), JSON.stringify(parsed.data.questions), Date.now(), parseId(req.params.id), currentUser(res).id);
  if (!changes) return void res.status(404).json({ error: "That quiz doesn't exist." });
  cleanup(currentUser(res).id);
  res.sendStatus(204);
});

quizRouter.get("/api/quizzes/:id/results", (req, res) => {
  const quizId = parseId(req.params.id);
  const games = pastGames("quiz_id = ? and owner_id = ?", quizId, currentUser(res).id);
  res.json(games);
});

quizRouter.delete("/api/quizzes/:id", (req, res) => {
  db().prepare("delete from quizzes where id = ? and owner_id = ?").run(parseId(req.params.id), currentUser(res).id);
  cleanup(currentUser(res).id);
  res.sendStatus(204);
});
