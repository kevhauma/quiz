# 6. zod ships to every phone

**Group:** Should fix · **Where:** `src/shared/protocol.ts:2`, `src/client/pages/editor/Editor.tsx:4`,
`src/client/pages/editor/QuizSettings.tsx:1`

- **What this is:** `protocol.ts` holds both the zod message schema and some shared constants. Its comment says
  "The client imports types only, so zod stays out of the browser bundle."
- **Problem:** The editor imports the values `DEFAULT_REACTIONS`, `MAX_REACTIONS` and `MAX_REACTION_LENGTH`,
  so the whole module, zod included, ends up in the client bundle. A test build showed zod code in the 382 KB
  `index-*.js` that every player's phone downloads.
- **Fix:** Move the `ClientMessage` schema into `src/server/socket.ts`. In `protocol.ts`, declare the
  `ClientMessage` type by hand, or move the three constants into a small zod-free file.
- **If we skip it:** Slower first load on phones, often on venue Wi-Fi.
