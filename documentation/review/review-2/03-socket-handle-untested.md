# 3. Nothing tests who may do what on the socket

**Group:** Should fix · **Effort:** medium · **Where:** `src/server/socket.ts:92-135` (`handle`)

- **What this is:** `handle` is the trust boundary. It decides whether a message comes from a player or the
  quizmaster (`canControl`) before it changes the room.
- **Problem:** It is fallow's most complex server function after `viewFor` (cyclomatic 34), and no test covers it.
  If a refactor moved the `canControl` line below the `judge` branch, any player could judge answers or end the room,
  and nothing would fail.
- **Fix:** Export `handle` and add one test with a fake `ws`: a player's `host`, `judge` and `mode` messages are
  refused, and the remote's go through.
- **If we skip it:** The most security-sensitive branch can break without anyone noticing.
