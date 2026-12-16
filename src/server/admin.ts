// The super admin's read-only view of every account, its quizzes and its pool submissions (ADMIN_DISCORD_ID).
import { Router } from "express";
import { requireAdmin } from "./auth.ts";
import { db } from "./db.ts";
import { submissionsBy } from "./pool.ts";
import { parseId } from "./quizzes.ts";

export const adminRouter = Router();
adminRouter.use("/api/admin", requireAdmin);

// ?q= matches part of the display name (any case) or the exact Discord ID. shortcut: first 100 matches, page when users outgrow it.
adminRouter.get("/api/admin/users", (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  res.json(
    db()
      .prepare(
        `select u.id, u.display_name as name, u.discord_id as discordId, u.created_at as createdAt, count(q.id) as quizCount
         from users u left join quizzes q on q.owner_id = u.id
         where @q = '' or instr(lower(u.display_name), lower(@q)) > 0 or u.discord_id = @q
         group by u.id order by u.created_at desc limit 100`,
      )
      .all({ q }),
  );
});

adminRouter.get("/api/admin/users/:id", (req, res) => {
  const id = parseId(req.params.id);
  const user = db().prepare("select id, display_name as name, discord_id as discordId, created_at as createdAt from users where id = ?").get(id);
  if (!user) return void res.status(404).json({ error: "That user doesn't exist." });
  const quizzes = db()
    .prepare("select id, title, questions, updated_at as updatedAt from quizzes where owner_id = ? order by updated_at desc")
    .all(id) as { questions: string }[];
  const poolQuestions = submissionsBy(id);
  res.json({ ...user, quizzes: quizzes.map((quiz) => ({ ...quiz, questions: JSON.parse(quiz.questions) })), poolQuestions });
});
