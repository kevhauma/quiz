# 1. The public repo hands out your admin rights

**Group:** Must fix · **Effort:** quick · **Where:** `.env.example:11`

- **What this is:** The example config. Its first line tells self-hosters to copy it to `.env`.
- **Problem:** It holds your real `ADMIN_DISCORD_ID`, and the repo is public. Anyone who copies it as told makes your
  Discord account the super admin of their instance, who can see all their users and quizzes and review their pool.
- **Fix:** Blank it: `ADMIN_DISCORD_ID=`.
- **If we skip it:** Other people's users are exposed to your account without them knowing.
