# 4. Error pages show stack traces to visitors

**Group:** Should fix · **Where:** `package.json` (`start` script), `deploy/quiz.service`

- **What this is:** Express shows a full stack trace on its default error page unless `NODE_ENV=production` is
  set.
- **Problem:** Nothing sets it. Invalid JSON sent to `/api/quizzes`, a missing `/images/x.png` (static with
  `fallthrough: false`), or a Discord network error in `/auth/discord/callback` returns server file paths and
  library internals.
- **Fix:** Add `Environment=NODE_ENV=production` to the systemd unit, and set it in the `start` script.
- **If we skip it:** A small information leak, plus HTML error pages where the client expects JSON.
