# 2. Deleting a quiz during its game crashes the server at the podium

**Group:** Must fix · **Where:** `src/server/rooms.ts:140-144` (`saveResult`), `src/server/socket.ts:96-100`,
`src/server/quizzes.ts:130-134`

- **What this is:** When a game reaches the podium, `saveResult` inserts a row into `results` with `quiz_id`.
- **Problem:** `results.quiz_id` is a foreign key (a column that must point to an existing row), and
  `foreign_keys = ON`. `DELETE /api/quizzes/:id` doesn't check for a live room, so the host can delete the
  quiz while it is being played. At the podium the insert then fails with "FOREIGN KEY constraint failed".
  The error is thrown inside the WebSocket `message` handler, nothing catches it, and the process exits.
- **Fix:** Insert `(select id from quizzes where id = ?)` instead of the raw `quiz_id`, so a deleted quiz gives
  `null`, the same as `on delete set null`. Also wrap the body of `ws.on("message")` in a try/catch that logs,
  so one failing step can't take down the whole server.
- **If we skip it:** One click on "Delete" in another tab ends every room on the instance.
