# 3. Saving a quiz deletes pictures that are still in use

**Group:** Must fix · **Where:** `src/server/images.ts:35-43` (`cleanupImages`), called from
`src/server/quizzes.ts:101,118,132`

- **What this is:** After each quiz save or delete, `cleanupImages` removes the owner's uploads that none of
  their saved quizzes or results mention, then `sweepImages` deletes those files from disk.
- **Problem:** It doesn't look at the live room's copy of the quiz, or at uploads that haven't been saved yet.
  - Case 1: the host edits a running quiz and swaps a picture. The old file is deleted, and the TV and phones
    show a broken image for that question. "Play again" and the result saved at the podium break too.
  - Case 2: the host uploads a picture in one editor tab and saves or deletes another quiz in a second tab.
    The new upload is deleted before it is ever saved.
- **Fix:** Pass the live quiz in from `quizzes.ts`
  (`cleanupImages(id, JSON.stringify(liveFor(id)?.quiz ?? ""))`) and add it to the text that `used` is built
  from. Also skip images uploaded in the last 24 hours (`and created_at < ?` on the select).
- **If we skip it:** Pictures disappear in the middle of a game, and the files can't be recovered.
