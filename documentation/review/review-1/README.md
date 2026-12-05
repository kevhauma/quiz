# Review 1 — full repo audit (2026-12-05)

Scope: the whole repo, on correctness, safety, load, tests, speed and lean code. Load assumed: one self-hosted
instance with a few rooms at once and up to 16 players each. Anyone can sign up, and anyone can open the socket.
Tests (21) and typecheck passed when the review ran.

## Must fix

1. [Any visitor can crash the server with one oversized message](01-ws-error-crash.md)
2. [Deleting a quiz during its game crashes the server at the podium](02-deleted-quiz-result-crash.md)
3. [Saving a quiz deletes pictures that are still in use](03-cleanup-deletes-used-pictures.md)

## Should fix

4. [Error pages show stack traces to visitors](04-stack-traces-in-errors.md)
5. [Uploads can use up all the server's memory](05-upload-memory.md)
6. [zod ships to every phone](06-zod-in-client-bundle.md)
7. [Double-clicking Save on a new quiz creates two quizzes](07-double-save-duplicates.md)
8. [Nothing tests what each screen is allowed to see](08-viewfor-untested.md)
9. [The same types and defaults are written out in three places](09-duplicated-types.md)
10. [Dead code: the `end` step and the `"ended"` phase](10-dead-ended-phase.md)

## Nice to have

11. [Failed deletes and history loads go unhandled](11-unhandled-client-errors.md)

Left out (smaller): the `IP_HEADER` value is trusted without checks, a picture URL containing `"` breaks the
blurred background, and the 512 kb JSON limit sits slightly below the largest quiz validation allows.

**Verdict:** fix 1 and 2 first. Both are one-line changes, and each lets one person end every running game.
Then fix 3.

**Lean:** about −25 lines possible, no dependencies removed.

**Not checked:** the CSS, the `design/` files, DESIGN.md, PLAN.md, `scripts/generate_avatars.py`, and about 50
small presentational components. I didn't run the app or reproduce 1 and 2. Both come from reading the code
and the `ws` source.
