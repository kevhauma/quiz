# 8. Nothing tests what each screen is allowed to see

**Group:** Should fix · **Where:** `src/server/rooms.ts:85-133` (`viewFor`), `src/server/images.ts:35-43`
(`cleanupImages`)

- **What this is:** `viewFor` builds the state each screen receives and hides answers: no points while a
  question is open, and no picker avatars on "bars" reveals.
- **Problem:** It decides what players may see, but no test fails if it starts leaking points during a
  question or picker avatars on an anonymous reveal. `cleanupImages`, which deletes files, has no test either.
- **Fix:** Export `viewFor` and add one test that builds a live room (`createLive`) in the question phase and
  with `reveal: "bars"`, then checks that `question.options` has no points and `pickers` is `null`.
- **If we skip it:** A future refactor can quietly show players the answers.
