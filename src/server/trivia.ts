// Quick quiz: a live game from questions fetched from Open Trivia DB on the spot, with no saved quiz.
import { Router } from "express";
import { z } from "zod";
import type { ChoiceQuestion } from "../shared/protocol.ts";
import { MAX_POINTS, POINTS_STEP, TRIVIA_CATEGORIES, TRIVIA_DIFFICULTIES, type DifficultyPoints, type TriviaDifficulty } from "../shared/trivia.ts";
import { currentUser, requireUser } from "./auth.ts";
import { pastGames, QuizInput } from "./quizzes.ts";
import { createLive, endLive, ended, links, liveFor, startSolo } from "./rooms.ts";

type Trivia = { type: string; difficulty: string; question: string; correct_answer: string; incorrect_answers: string[] };
type Fetched = { ok: true; questions: ChoiceQuestion[] } | { ok: false; error: string };

const decode = (text: string) => Buffer.from(text, "base64").toString("utf8");

// The room shuffles multiple choice once per game; true/false keeps True before False.
// points: what a correct answer scores at each difficulty.
export const toQuestion = (trivia: Trivia, points: DifficultyPoints): ChoiceQuestion => {
  const correct = decode(trivia.correct_answer);
  const wrong = trivia.incorrect_answers.map(decode);
  const difficulty = decode(trivia.difficulty) as TriviaDifficulty;
  const options = [{ text: correct, points: points[difficulty] }, ...wrong.map((text) => ({ text, points: 0 }))];
  const boolean = decode(trivia.type) === "boolean";
  return {
    text: decode(trivia.question),
    options: boolean ? options.toSorted((a, b) => b.text.localeCompare(a.text)) : options,
    shuffle: !boolean,
  };
};

// Open Trivia DB response codes: 1 not enough questions, 5 rate limited (one call per IP every 5 s).
const errors: Record<number, string> = {
  1: "Not enough questions for that category and difficulty, try fewer.",
  5: "Trivia service is busy, try again in a few seconds.",
};
const unreachable = "Couldn't reach the trivia service.";

const fetchTrivia = async (amount: number, category: number | null, difficulty: TriviaDifficulty | null, points: DifficultyPoints): Promise<Fetched> => {
  const url = new URL("https://opentdb.com/api.php");
  url.searchParams.set("amount", `${amount}`);
  url.searchParams.set("encode", "base64");
  if (category !== null) url.searchParams.set("category", `${category}`);
  if (difficulty !== null) url.searchParams.set("difficulty", difficulty);
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    const body = (await response.json()) as { response_code: number; results: Trivia[] };
    if (body.response_code !== 0) return { ok: false, error: errors[body.response_code] ?? unreachable };
    return { ok: true, questions: body.results.map((trivia) => toQuestion(trivia, points)) };
  } catch {
    return { ok: false, error: unreachable };
  }
};

const categoryIds = TRIVIA_CATEGORIES.map((c) => c.id);
const PointsInput = z.number().int().min(POINTS_STEP).max(MAX_POINTS);
// One difficulty plays every correct answer at 1000; the per-difficulty points apply to "Any" (mixed).
const SINGLE_DIFFICULTY_POINTS: DifficultyPoints = { easy: MAX_POINTS, medium: MAX_POINTS, hard: MAX_POINTS };
const StartQuick = z.object({
  category: z.number().int().refine((id) => categoryIds.includes(id)).nullable(),
  difficulty: z.enum(TRIVIA_DIFFICULTIES).nullable(),
  amount: z.number().int().min(1).max(50),
  points: z.object({ easy: PointsInput, medium: PointsInput, hard: PointsInput }),
  settings: QuizInput.shape.settings,
  mode: z.enum(["pc", "phone", "solo"]),
  replace: z.boolean().optional(),
});

export const triviaRouter = Router();

triviaRouter.post("/api/rooms/quick", requireUser, async (req, res) => {
  const parsed = StartQuick.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json({ error: "Check the quick quiz settings." });
  const { category, difficulty, amount, points, settings, mode, replace } = parsed.data;
  const user = currentUser(res);
  const running = () => liveFor(user.id);
  // Checked before the fetch, so a refused start doesn't spend the trivia service's 5 s limit.
  if (running() && !replace) return void res.status(409).json({ error: "You already have a running room." });
  const correctPoints = difficulty === null ? points : SINGLE_DIFFICULTY_POINTS;
  const fetched = await fetchTrivia(amount, category, difficulty, correctPoints);
  if (!fetched.ok) return void res.status(502).json({ error: fetched.error });
  const categoryName = TRIVIA_CATEGORIES.find((c) => c.id === category)?.name;
  const solo = mode === "solo";
  const title = [categoryName ? `Quick quiz · ${categoryName}` : "Quick quiz", solo && "Solo"].filter(Boolean).join(" · ");
  // Solo keeps only the timer: a timeout counts as no answer, and the other settings are for a crowd.
  const played = solo ? { ...settings, closeOnTimeout: true, closeOnAllAnswered: false, hideStandings: true, reactions: [] } : settings;
  const quiz = QuizInput.safeParse({ title, settings: played, questions: fetched.questions });
  if (!quiz.success) return void res.status(502).json({ error: "The trivia service sent a question that doesn't fit, try again." });
  // Checked again: another start may have opened a room during the fetch.
  const current = running();
  if (current && !replace) return void res.status(409).json({ error: "You already have a running room." });
  if (current) endLive(current, ended);
  const live = createLive(user.id, undefined, quiz.data, mode);
  if (solo) startSolo(live, user.display_name);
  res.status(201).json(links(live));
});

triviaRouter.get("/api/rooms/quick/results", requireUser, (_req, res) => {
  const games = pastGames("quick = 1 and owner_id = ?", currentUser(res).id);
  res.json(games);
});
