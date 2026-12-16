# 8. The join limit can be dodged with a faked IP header

**Group:** Nice to have · **Effort:** quick · **Where:** `src/server/socket.ts:51-55` (`clientIp`),
`src/server/main.ts:60`

- **What this is:** Failed join attempts are limited per IP, read from `IP_HEADER` when it is set (cloudflared's
  `cf-connecting-ip`).
- **Problem:** The server listens on every interface. Anyone who reaches the port directly, not through the tunnel,
  can send their own header and get unlimited attempts.
- **Fix:** When `IP_HEADER` is set, listen on loopback only: `server.listen(config.port, "127.0.0.1", …)`.
- **If we skip it:** The limit doesn't hold for anyone on the same network as the server.
