# 10. Dead code: the `end` step and the `"ended"` phase

**Group:** Should fix · **Where:** `src/server/game/room.ts:130`, `Phase` in `src/server/game/room.ts:15` and
`src/shared/protocol.ts:5`, `src/server/game/room.test.ts:61-64`

- **What this is:** A game step that moves a room to `"ended"`.
- **Problem:** Only `room.test.ts` calls it. Ending a room really goes through `endLive` in `rooms.ts`, which
  deletes the room, so no view ever has `phase: "ended"`, and the client's checks never handle it.
- **Fix:** Delete `end`, its test, and `"ended"` from both `Phase` types.
- **If we skip it:** Readers think there is a state that never happens.
