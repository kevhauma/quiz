# 5. Uploads can use up all the server's memory

**Group:** Should fix · **Where:** `src/server/images.ts:47-59`

- **What this is:** `express.raw` holds each upload in memory, up to 80 MB, then hashes it and writes it
  synchronously.
- **Problem:** The accepted risk documented in PLAN covers disk space, not RAM. One signed-in user sending 20
  uploads in parallel holds about 1.6 GB in memory, which kills a small host. While a big file is hashed and
  written, the event loop is blocked and game timers stall.
- **Fix:** Allow one upload at a time per user: keep a `Set<number>` of user ids, return 429 while one is in
  progress, and remove the id in `res.on("close")`. About 4 lines.
- **If we skip it:** Any Discord account can bring the instance down.
