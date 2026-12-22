import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, expect, test, vi } from "vitest";

const listen = (app: express.Express) =>
  new Promise<{ url: string; close: () => void }>((done) => {
    const server = app.listen(0, () =>
      done({ url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, close: () => server.close() }),
    );
  });

// A stand-in jacket that keeps every event the middleware posts.
const events: { method: string; route: string; status: number }[] = [];
const fakeJacket = express().post("/e", express.json(), (req, res) => void (events.push(...req.body), res.sendStatus(204)));
const tracker = await listen(fakeJacket);
afterAll(() => tracker.close());

test("sends route templates only, never a path with a secret or a code", async () => {
  vi.stubEnv("JACKET_URL", tracker.url);
  vi.stubEnv("JACKET_TOKEN", "test-token");
  vi.useFakeTimers({ toFake: ["setInterval"] });
  const { jacket, withJacketTag } = await import("./jacket.ts"); // reads its env on import, as in production

  // Shaped like main.ts: mounted on /api, a root router naming full paths, a 403 gate and the /api 404.
  const router = express.Router().get("/api/quizzes/:id", (_req, res) => void res.json({}));
  const app = express();
  app.use("/api", jacket);
  app.use((req, res, next) => (req.method === "POST" ? void res.sendStatus(403) : next()));
  app.use(router);
  app.use("/api", (_req, res) => void res.status(404).json({}));
  app.get("/{*path}", (_req, res) => void res.send("page"));
  const site = await listen(app);

  await fetch(`${site.url}/api/quizzes/42?x=1`);
  await fetch(`${site.url}/api/rooms/Zk3_secret-Token`); // no route: 404
  await fetch(`${site.url}/api/rooms`, { method: "POST" }); // 403 before any router
  await fetch(`${site.url}/display/Zk3_secret-Token`); // a page: s.js reports those, not the middleware
  vi.advanceTimersByTime(5000);
  await vi.waitFor(() => expect(events).toHaveLength(3));
  site.close();

  expect(events.map(({ method, route, status }) => [method, route, status])).toEqual([
    ["GET", "/api/quizzes/:id", 200],
    ["GET", "/api/(unknown)", 404],
    ["POST", "/api/(unknown)", 403],
  ]);
  expect(withJacketTag("<head></head>")).toBe(
    `<head><script defer src="${tracker.url}/s.js" data-mask="/display/,/remote/,/join/"></script></head>`,
  );
  vi.useRealTimers();
  vi.unstubAllEnvs();
});
