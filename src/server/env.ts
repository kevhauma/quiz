// Settings from the environment (.env is loaded by `node --env-file-if-exists`).
const port = Number(process.env.PORT ?? 3000);

export const config = {
  port,
  publicUrl: (process.env.PUBLIC_URL ?? `http://localhost:${port}`).replace(/\/$/, ""),
  discordClientId: process.env.DISCORD_CLIENT_ID ?? "",
  discordClientSecret: process.env.DISCORD_CLIENT_SECRET ?? "",
  // Behind a tunnel, the header carrying the visitor's IP (cloudflared sets cf-connecting-ip). Empty: the socket address.
  ipHeader: (process.env.IP_HEADER ?? "").toLowerCase(),
  dataDir: process.env.DATA_DIR || "./data",
  // The one account (by Discord user ID) that may see every user and their quizzes. Empty: nobody.
  adminDiscordId: process.env.ADMIN_DISCORD_ID ?? "",
};

export const discordRedirectUri = () => `${config.publicUrl}/auth/discord/callback`;
