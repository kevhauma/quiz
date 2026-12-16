# 7. "Saved." never shows after the first save of a new quiz

**Group:** Nice to have · **Effort:** quick · **Where:** `src/client/pages/editor/Editor.tsx:40-44`,
`src/client/App.tsx:37`

- **What this is:** The first save of a new quiz replaces `/quizzes/new` with `/quizzes/12`.
- **Problem:** `App` keys each page by its path, so the editor remounts and `setStatus({ saved: true })` runs on the
  old instance, which is gone. Anything typed while the request ran is lost too, because the new instance refetches.
- **Fix:** Pass a flag in `history.state` (or a query param) and show "Saved." from it on mount.
- **If we skip it:** The first save looks like it didn't work.
