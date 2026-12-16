// Discord login (authorization code flow with plain fetch) and the session cookie.
import { createHash, randomBytes } from "node:crypto";
import { Router, type CookieOptions, type RequestHandler } from "express";
import { db } from "./db.ts";
import { config, discordRedirectUri } from "./env.ts";

export type User = { id: number; discord_id: string; display_name: string };

const SESSION_COOKIE = "quiz_session";
const STATE_COOKIE = "quiz_oauth_state";
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const DISCORD_TIMEOUT_MS = 10_000;
const cookie: CookieOptions = { httpOnly: true, secure: true, sameSite: "lax", path: "/" };

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export const readCookie = (header: string | undefined, name: string): string | undefined =>
  header
    ?.split(";")
    .map((part) => part.trim().split("="))
    .find(([key]) => key === name)?.[1];

export const userFromCookie = (header: string | undefined): User | undefined => {
  const token = readCookie(header, SESSION_COOKIE);
  if (!token) return undefined;
  return db()
    .prepare(
      "select u.id, u.discord_id, u.display_name from sessions s join users u on u.id = s.user_id where s.token_hash = ? and s.expires_at > ?",
    )
    .get(hash(token), Date.now()) as User | undefined;
};

export const requireUser: RequestHandler = (req, res, next) => {
  const user = userFromCookie(req.headers.cookie);
  if (!user) return void res.status(401).json({ error: "Log in first." });
  res.locals.user = user;
  next();
};

export const currentUser = (res: { locals: Record<string, unknown> }) => res.locals.user as User;

export const isAdmin = (user: User) => config.adminDiscordId !== "" && user.discord_id === config.adminDiscordId;

export const requireAdmin: RequestHandler = (req, res, next) =>
  requireUser(req, res, () => (isAdmin(currentUser(res)) ? next() : void res.status(403).json({ error: "Admins only." })));

export const clearSessionCookie = (res: Parameters<RequestHandler>[1]) => res.clearCookie(SESSION_COOKIE, cookie);

const fail = (res: Parameters<RequestHandler>[1], message: string) =>
  res.status(400).type("text").send(`${message} Go back to the home page and try again.`);

export const authRouter = Router();

authRouter.get("/auth/discord", (_req, res) => {
  if (!config.discordClientId) return void res.status(500).type("text").send("Discord login is not configured on this server.");
  const state = randomBytes(16).toString("base64url");
  res.cookie(STATE_COOKIE, state, { ...cookie, maxAge: 10 * 60 * 1000 });
  const params = new URLSearchParams({
    response_type: "code",
    client_id: config.discordClientId,
    scope: "identify",
    redirect_uri: discordRedirectUri(),
    state,
    prompt: "none",
  });
  res.redirect(`https://discord.com/oauth2/authorize?${params}`);
});

authRouter.get("/auth/discord/callback", async (req, res) => {
  const { code, state } = req.query;
  const expected = readCookie(req.headers.cookie, STATE_COOKIE);
  res.clearCookie(STATE_COOKIE, cookie);
  if (typeof code !== "string" || typeof state !== "string" || !expected || state !== expected) return void fail(res, "Login failed.");

  // One time budget for both calls; a timeout or network failure reads as a refused login.
  const signal = AbortSignal.timeout(DISCORD_TIMEOUT_MS);
  const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: config.discordClientId,
      client_secret: config.discordClientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: discordRedirectUri(),
    }),
  }).catch(() => undefined);
  if (!tokenResponse?.ok) return void fail(res, "Discord did not accept the login.");
  const { access_token } = (await tokenResponse.json()) as { access_token: string };

  const meResponse = await fetch("https://discord.com/api/users/@me", { headers: { Authorization: `Bearer ${access_token}` }, signal }).catch(() => undefined);
  if (!meResponse?.ok) return void fail(res, "Could not read your Discord profile.");
  const me = (await meResponse.json()) as { id: string; username: string; global_name?: string | null };

  const { id: userId } = db()
    .prepare(
      `insert into users (discord_id, display_name, created_at) values (?, ?, ?)
       on conflict(discord_id) do update set display_name = excluded.display_name returning id`,
    )
    .get(me.id, me.global_name || me.username, Date.now()) as { id: number };

  const token = randomBytes(32).toString("base64url");
  db().prepare("delete from sessions where expires_at <= ?").run(Date.now());
  db().prepare("insert into sessions (token_hash, user_id, expires_at) values (?, ?, ?)").run(hash(token), userId, Date.now() + SESSION_MS);
  res.cookie(SESSION_COOKIE, token, { ...cookie, maxAge: SESSION_MS });
  res.redirect("/quizzes");
});

authRouter.post("/auth/logout", (req, res) => {
  const token = readCookie(req.headers.cookie, SESSION_COOKIE);
  if (token) db().prepare("delete from sessions where token_hash = ?").run(hash(token));
  res.clearCookie(SESSION_COOKIE, cookie).sendStatus(204);
});

authRouter.get("/api/me", requireUser, (_req, res) => {
  const user = currentUser(res);
  res.json({ id: user.id, name: user.display_name, admin: isAdmin(user) });
});
