# Review 2 — full repo audit (2026-12-16)

Scope: the whole repo, on correctness, safety, load, tests, speed and lean code, plus a complexity pass with
`npx fallow`. Load assumed: one self-hosted instance with a few rooms at once and up to 16 players each. Anyone with
a Discord account can sign up, and anyone can open the socket. Tests (45), typecheck and `npm audit` (0
vulnerabilities) passed when the review ran. The must-fix items of [review 1](../review-1/README.md) are fixed.

## Must fix

1. [The public repo hands out your admin rights](01-admin-id-in-env-example.md)

## Should fix

2. [The editor loses unsaved work without a warning](02-editor-unsaved-changes.md)
3. [Nothing tests who may do what on the socket](03-socket-handle-untested.md)
4. [No backups, and migrations run unbacked on startup](04-no-backups.md)
5. [No CI on a public repo](05-no-ci.md)
6. [The 5-tag limit is written in two places](06-max-tags-twice.md)

## Nice to have

7. ["Saved." never shows after the first save of a new quiz](07-new-quiz-saved-message.md)
8. [The join limit can be dodged with a faked IP header](08-ip-header-spoofing.md)
9. [Discord login calls have no timeout](09-discord-fetch-timeout.md)
10. [Nine exports nobody uses](10-unused-exports.md)

Left out (smaller): `scripts/__pycache__/` isn't in `.gitignore`, the public repo has no LICENSE, and fallow's 50
duplicated lines (0.9%) are too small to merge.

## Fallow

Health score 82 (B): average cyclomatic complexity 2.1, maintainability 90.4, duplication 0.9%, dead exports 3.1%.

- **Complexity:** `viewFor` (`rooms.ts`, cyclomatic 51), `Stage` (`display/Stage.tsx`, 39), `Player`
  (`player/Player.tsx`, 34) and `handle` (`socket.ts`, 34) are flagged critical. `viewFor` does one job (build each
  screen's view) and is tested, so don't split it for the score. `handle` is the one that matters: see 3.
- **Import cycle:** `quizzes.ts` ↔ `rooms.ts`. Safe today, because both sides use the import only inside functions.
- **Security candidates:** all 5 are false positives. Image file names are a SHA-256 hash plus a type sniffed from
  the bytes, the outgoing URLs are fixed, `sendFile` gets a constant, and the QR SVG comes from the library.

## Quick wins vs heavy investments

- **Quick wins (an afternoon):** 1, 4, 5, 6, 7, 8, 9, 10, then 2.
- **Medium:** 3.
- **Heavy, and accepted on purpose today, so not findings:**
  - Live rooms die on every restart or deploy (`deploy/quiz.service` says so). Persisting room state to SQLite fixes
    it. Only worth it if you deploy while games run.
  - No per-user picture quota (PLAN § Pictures: 80 MB per upload, no cap). With open Discord sign-up, one person can
    fill the disk, and then SQLite writes fail for everyone. Becomes necessary once strangers use the instance.

**Verdict:** healthy. Fix 1 today, then 4 and 5.

**Lean:** about −2 lines possible, no dependencies removed.

**Not checked:** the CSS, `design/`, `Stage.tsx` internals, about 60 small presentational components, and
`scripts/generate_avatars.py`. I didn't run the app. Everything comes from reading the code, the tests and the fallow
output.
