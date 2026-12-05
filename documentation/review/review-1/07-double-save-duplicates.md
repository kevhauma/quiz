# 7. Double-clicking Save on a new quiz creates two quizzes

**Group:** Should fix · **Where:** `src/client/pages/editor/Editor.tsx:32-44,95`

- **What this is:** On a new quiz, Save POSTs to `/api/quizzes`, then moves to the new quiz's URL.
- **Problem:** The button stays enabled while the request runs. Two quick clicks send two POSTs and create two
  copies.
- **Fix:** Keep a `saving` flag in state, set it during the request, and disable the Save button while it's
  true.
- **If we skip it:** Users end up with duplicate quizzes and have to delete one by hand.
