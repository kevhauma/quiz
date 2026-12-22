// jacket: page views and /api calls, sent to $JACKET_URL. Copied from jacket's README § Backend middleware, with
// money-mosaic's change: a request without a route template sends UNKNOWN_ROUTE, never its path. Unset: nothing.
import type { IncomingMessage, ServerResponse } from "node:http";

type ApiEvent = { ts: number; method: string; route: string; status: number; durationMs: number; ua: string };
const { JACKET_URL, JACKET_TOKEN } = process.env;
const buffer: ApiEvent[] = []; // capped at 500, so a down tracker never grows memory
export const UNKNOWN_ROUTE = "/api/(unknown)";

if (JACKET_URL) {
  setInterval(() => {
    // 25 per POST stays under jacket's 16 KB body limit. A failed batch is dropped.
    while (buffer.length) {
      fetch(`${JACKET_URL}/e`, {
        method: "POST", body: JSON.stringify(buffer.splice(0, 25)), signal: AbortSignal.timeout(2000),
        headers: { authorization: `Bearer ${JACKET_TOKEN}`, "content-type": "application/json" },
      }).catch(() => {});
    }
  }, 5000).unref();
}

type Req = IncomingMessage & { route?: { path: string } };

// Mounted on /api. The routers sit at the root and name full paths, so req.route.path is the whole template.
export const jacket = (req: Req, res: ServerResponse, next: () => void): void => {
  if (!JACKET_URL) return next();
  const start = performance.now();
  res.on("finish", () => {
    if (buffer.length >= 500) return;
    buffer.push({
      ts: Date.now(), method: req.method ?? "GET", status: res.statusCode, durationMs: performance.now() - start,
      route: req.route?.path ?? UNKNOWN_ROUTE, // a 403 from the origin check or a 404 has no template
      ua: (req.headers["user-agent"] ?? "").slice(0, 256),
    });
  });
  next();
};

// The page-view tag. Room secrets (/display, /remote) and room codes (/join) in the path are sent as :id.
export const withJacketTag = (html: string): string =>
  JACKET_URL
    ? html.replace("</head>", `<script defer src="${JACKET_URL}/s.js" data-mask="/display/,/remote/,/join/"></script></head>`)
    : html;
