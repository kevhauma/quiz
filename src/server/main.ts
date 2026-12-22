// One process serves the API, the WebSocket and the web pages. Run with plain `node` (native TypeScript type
// stripping): `npm run dev` serves the client through Vite's middleware, `npm start` serves the `vite build` output.
import { mkdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { resolve } from "node:path";
import express from "express";
import { adminRouter } from "./admin.ts";
import { authRouter } from "./auth.ts";
import { loadAvatars } from "./avatars.ts";
import { db } from "./db.ts";
import { config } from "./env.ts";
import { imageDir, imageRouter } from "./images.ts";
import { jacket, withJacketTag } from "./jacket.ts";
import { poolRouter } from "./pool.ts";
import { quizRouter } from "./quizzes.ts";
import { roomRouter, setAvatars } from "./rooms.ts";
import { attachSockets } from "./socket.ts";
import { triviaRouter } from "./trivia.ts";

const prod = process.argv.includes("--prod");
const writes = new Set(["POST", "PUT", "PATCH", "DELETE"]);

setAvatars(loadAvatars()); // throws, and so refuses to start, with fewer than 16 avatars
db(); // opens the database and applies migrations before the first request
mkdirSync(imageDir, { recursive: true });

const app = express();
// Express's default error page shows the stack trace unless env is production.
if (prod) app.set("env", "production");
const server = createServer(app);

app.use("/api", jacket);
app.use((req, res, next) => {
  // Secret links (display, remote) must not leak to other sites through the Referer header.
  res.setHeader("Referrer-Policy", "no-referrer");
  // Writes from another site are refused (SameSite=Lax covers the rest). An unparseable Origin counts as foreign.
  const origin = req.headers.origin;
  const foreign = origin !== undefined && (!URL.canParse(origin) || new URL(origin).host !== req.headers.host);
  if (writes.has(req.method) && foreign) return void res.sendStatus(403);
  next();
});
app.use(express.json({ limit: "512kb" }));
app.use(authRouter, quizRouter, roomRouter, triviaRouter, imageRouter, poolRouter, adminRouter);
app.use("/api", (_req, res) => void res.status(404).json({ error: "Not found." }));
// Content-addressed, so cached for good; nosniff keeps browsers to the type checked at upload.
app.use(
  "/images",
  express.static(imageDir, { index: false, immutable: true, maxAge: "1y", fallthrough: false, setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff") }),
);

if (prod) {
  app.use(express.static("dist", { index: false }));
  // Every other GET is a page of the single-page app.
  const index = withJacketTag(readFileSync(resolve("dist/index.html"), "utf8"));
  app.get("/{*path}", (_req, res) => void res.type("html").send(index));
} else {
  const { createServer: createVite } = await import("vite");
  const vite = await createVite({ server: { middlewareMode: true, hmr: { server } }, appType: "spa" });
  app.use(vite.middlewares);
}

attachSockets(server);
server.listen(config.port, () => console.log(`Quiz on http://localhost:${config.port} (${prod ? "production" : "development"}), public URL ${config.publicUrl}`));
