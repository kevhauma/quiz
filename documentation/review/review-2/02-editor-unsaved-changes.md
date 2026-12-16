# 2. The editor loses unsaved work without a warning

**Group:** Should fix · **Effort:** quick (~15 lines) · **Where:** `src/client/pages/editor/Editor.tsx:13-51`,
`src/client/lib.ts:11-14` (`navigate`)

- **What this is:** The quiz editor keeps every change in memory until you click Save.
- **Problem:** Edit 20 questions, then close the tab or click a link, and every edit is gone. Nothing asks first: the
  repo has no `beforeunload` anywhere.
- **Fix:** Keep the last saved quiz and compare it with the current one to get a dirty flag. While dirty, add a
  `beforeunload` listener, and have `navigate()` ask with `confirm()` before leaving the page.
- **If we skip it:** Users lose real work, usually a lot of it.
