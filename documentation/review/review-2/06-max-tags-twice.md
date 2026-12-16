# 6. The 5-tag limit is written in two places

**Group:** Should fix · **Effort:** quick · **Where:** `src/client/pages/pool/TagsField.tsx:4`,
`src/server/pool.ts:12`

- **What this is:** The maximum number of tags on a pool question.
- **Problem:** Client and server each define `MAX_TAGS = 5`. Raise the server's to 8 and the form still stops at 5.
- **Fix:** Move `MAX_TAGS` to `src/shared/protocol.ts`, next to `MAX_REACTIONS`, and import it in both.
- **If we skip it:** The two limits drift apart.
