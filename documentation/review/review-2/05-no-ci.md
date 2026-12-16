# 5. No CI on a public repo

**Group:** Should fix · **Effort:** quick · **Where:** the repo root (no `.github/`)

- **What this is:** Tests, typecheck and build run only when someone remembers to run them.
- **Problem:** A push to `main` can break the build or the tests, and nobody learns about it until the next deploy.
- **Fix:** One GitHub Actions workflow on push: `npm ci && npm run typecheck && npm test && npm run build`.
- **If we skip it:** Breakage shows up in production instead of on push.
