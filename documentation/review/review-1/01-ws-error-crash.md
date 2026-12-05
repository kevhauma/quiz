# 1. Any visitor can crash the server with one oversized message

**Group:** Must fix · **Where:** `src/server/socket.ts:107-128`

- **What this is:** Every game screen opens a WebSocket to `/ws`. The server limits each message to 16 KB
  (`maxPayload`).
- **Problem:** When a message is too big or badly formed, the `ws` library emits an `error` event on that socket
  (`node_modules/ws/lib/websocket.js:1272`). Nothing listens for it, and in Node an `error` event with no
  listener throws and kills the process. Anyone can send a 17 KB frame to `/ws`, no login needed. A
  non-browser client can set any `Origin` header, so the same-origin check doesn't stop it.
- **Fix:** Add one line in `onConnection`: `ws.on("error", () => {});`. The socket closes by itself
  afterwards.
- **If we skip it:** Anyone who finds this can stop every game, as often as they like.
