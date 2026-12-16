# 10. Nine exports nobody uses

**Group:** Nice to have · **Effort:** quick · **Where:** found by `npx fallow dead-code`

- **What this is:** `readCookie`, `userFromCookie` and `User` (`src/server/auth.ts`), `QuestionInput`
  (`src/server/quizzes.ts`), `Player` (`src/server/game/room.ts`), `Seconds` (`src/client/pages/editor/QuizSettings.tsx`),
  `DEFAULT_REACTIONS` (`src/shared/protocol.ts`), `Cue` (`src/client/sound.ts`) and `MAX_TAGS`
  (`src/client/pages/pool/TagsField.tsx`, gone anyway with 6).
- **Problem:** Each is used only inside its own file, so the export makes the module look bigger than it is.
- **Fix:** Drop the `export` keyword from each.
- **If we skip it:** Only noise, and fallow keeps reporting them.
