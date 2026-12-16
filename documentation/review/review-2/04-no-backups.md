# 4. No backups, and migrations run unbacked on startup

**Group:** Should fix · **Effort:** quick · **Where:** `deploy/quiz.service`, `src/server/db.ts:8-21`

- **What this is:** Every quiz, result and picture lives in `data/` (`db.sqlite` and `images/`).
- **Problem:** A dead disk loses all of it. A migration that is wrong but doesn't fail rewrites data with no way
  back; 005 and 006 already rewrite every saved standing with `replace()`.
- **Fix:** A daily systemd timer that runs `sqlite3 data/db.sqlite ".backup …"` and copies `data/images`. Or call
  `connection.backup()` in `migrate` when a migration is pending.
- **If we skip it:** One bad day loses every user's quizzes and history.
