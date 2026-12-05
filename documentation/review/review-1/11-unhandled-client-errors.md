# 11. Failed deletes and history loads go unhandled

**Group:** Nice to have · **Where:** `src/client/pages/quizzes/Quizzes.tsx:40-50`,
`src/client/pages/quizzes/QuizRow.tsx:12-15`, `src/client/pages/static/Account.tsx:20-26`

- **What this is:** The Delete, End room, History, Log out and Delete account handlers call `api()` and `await`
  it.
- **Problem:** They have no `catch`. If a session expires, the click does nothing, and the browser logs an
  unhandled promise rejection.
- **Fix:** Add `.catch((e) => setError(e.message))` wherever the page already has an error slot.
- **If we skip it:** The buttons sometimes seem to do nothing.
