# 9. Discord login calls have no timeout

**Group:** Nice to have · **Effort:** quick · **Where:** `src/server/auth.ts:74`, `src/server/auth.ts:88`

- **What this is:** The two calls to Discord during login (token, then profile).
- **Problem:** If Discord hangs, the login request hangs with it. The trivia fetch already has a timeout; these don't.
- **Fix:** Add `signal: AbortSignal.timeout(10_000)` to both `fetch` calls.
- **If we skip it:** Logins sometimes hang instead of showing "Login failed".
