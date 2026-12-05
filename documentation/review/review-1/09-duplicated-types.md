# 9. The same types and defaults are written out in three places

**Group:** Should fix · **Where:** `src/client/pages/editor/types.ts`, `src/server/game/room.ts:5-15,35,38-39`,
`src/shared/protocol.ts:5,17`, `src/client/pages/editor/Editor.tsx:15`, `src/client/ui/Countdown.tsx:4`

- **What this is:** `Option`, `Image`, `Question`, `Settings`, `Quiz`, `Phase`, `Standing`, `CLOSING_MS` and
  the default quiz settings.
- **Problem:** Each is defined twice and must change together. The new-quiz literal in `Editor.tsx` already
  repeats `DEFAULT_SETTINGS` by hand. Adding a setting means editing three files, and missing one still
  compiles.
- **Fix:** Put the types, `DEFAULT_SETTINGS` and `CLOSING_MS` once in `src/shared/` (zod-free, see
  [finding 6](06-zod-in-client-bundle.md)), and import them from the server, the editor and `Countdown`.
  Delete `editor/types.ts`.
- **If we skip it:** The client and server slowly drift apart.
