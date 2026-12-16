import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import type { ClientMessage, ServerMessage, View } from "../shared/protocol.ts";

// --- Routing: a handful of paths, so the History API is enough.
const subscribe = (onChange: () => void) => {
  addEventListener("popstate", onChange);
  return () => removeEventListener("popstate", onChange);
};
export const usePath = () => useSyncExternalStore(subscribe, () => location.pathname);

// The path of a page with unsaved changes (useUnsavedChanges): leaving it asks first. A replace is a redirect within
// the page's own flow (a new quiz getting its id), so it never asks.
let unsavedAt: string | null = null;
const mayLeave = () => unsavedAt === null || confirm("Leave without saving? Your changes will be lost.");

// The back button has already changed the URL; staying puts it back. Added at load, so it runs before usePath's listeners.
addEventListener("popstate", () => {
  if (unsavedAt !== null && location.pathname !== unsavedAt && !mayLeave()) history.pushState(null, "", unsavedAt);
});

// state: kept on the history entry, for the page that opens there (history.state).
export const navigate = (path: string, replace = false, state: unknown = null) => {
  if (!replace && !mayLeave()) return;
  unsavedAt = null;
  history[replace ? "replaceState" : "pushState"](state, "", path);
  dispatchEvent(new PopStateEvent("popstate"));
};

export const useUnsavedChanges = (dirty: boolean) => {
  useEffect(() => {
    if (!dirty) return;
    unsavedAt = location.pathname;
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener("beforeunload", onUnload);
    return () => {
      unsavedAt = null;
      removeEventListener("beforeunload", onUnload);
    };
  }, [dirty]);
};

// --- JSON API. Errors carry the HTTP status and any field issues from validation.
export type ApiError = Error & { status: number; issues: { path: string; message: string }[] };

export const api = async <T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> => {
  const response = await fetch(path, {
    method: init.method ?? "GET",
    headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  }).catch(() => {
    throw Object.assign(new Error("Couldn't reach the server. Check your connection and try again."), { status: 0, issues: [] });
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error ?? `Request failed (${response.status}).`), { status: response.status, issues: data.issues ?? [] });
  return data as T;
};

// --- localStorage can throw (private mode, blocked storage); the game still works without it, minus reconnects.
export const storage = {
  get: (key: string) => {
    try {
      return localStorage.getItem(key) ?? undefined;
    } catch {
      return undefined;
    }
  },
  set: (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch {}
  },
};

// --- The room socket. Reconnects with backoff and re-sends hello (so a refresh or a dropped Wi-Fi keeps the seat).
export type Gone = Extract<ServerMessage, { type: "gone" }>;

// curtained: scenes the screen covers with its own curtain (useCurtain); they swap in without a view transition, whose
// snapshots would draw above the curtain.
export const useRoom = (
  hello: () => ClientMessage,
  onJoined?: (deviceToken: string) => void,
  onReaction?: (emoji: string) => void,
  curtained?: (view: View) => boolean,
) => {
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [gone, setGone] = useState<Gone | null>(null);
  const [connected, setConnected] = useState(false);
  const socket = useRef<WebSocket | null>(null);
  const latest = useRef({ hello, onJoined, onReaction, curtained });
  latest.current = { hello, onJoined, onReaction, curtained };

  useEffect(() => {
    let stopped = false;
    let retry = 0;
    let timer: number | undefined;
    // A new scene (phase, question, picture size, or a player joining) swaps in through a view transition
    // (broadway/transitions.css). Views that arrive before the swap runs replace the pending one, so the newest always lands.
    const sceneOf = (v: View) => `${v.phase}:${v.index}:${v.fullPicture}:${v.you?.id ?? ""}`;
    let shown = "";
    let pending: View | null = null;
    const show = (next: View) => {
      if (pending) return void (pending = next);
      if (sceneOf(next) === shown || latest.current.curtained?.(next) || !document.startViewTransition) {
        shown = sceneOf(next);
        return setView(next);
      }
      pending = next;
      document.startViewTransition(() => {
        const latest = pending!;
        pending = null;
        shown = sceneOf(latest);
        flushSync(() => setView(latest));
      });
    };
    const connect = () => {
      const ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws`);
      socket.current = ws;
      ws.onopen = () => {
        retry = 0;
        setConnected(true);
        ws.send(JSON.stringify(latest.current.hello()));
      };
      ws.onmessage = (event) => {
        const message = JSON.parse(event.data) as ServerMessage;
        if (message.type === "view") show(message.view);
        else if (message.type === "error") setError(message.message);
        else if (message.type === "reaction") latest.current.onReaction?.(message.emoji);
        else if (message.type === "joined") latest.current.onJoined?.(message.deviceToken);
        else {
          stopped = true;
          setGone(message);
        }
      };
      ws.onclose = () => {
        setConnected(false);
        if (!stopped) timer = window.setTimeout(connect, Math.min(500 * 2 ** retry++, 8000));
      };
    };
    connect();
    return () => {
      stopped = true;
      clearTimeout(timer);
      socket.current?.close();
    };
  }, []);

  const send = useCallback((message: ClientMessage) => {
    setError(null);
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify(message));
  }, []);

  return { view, error, gone, connected, send };
};
