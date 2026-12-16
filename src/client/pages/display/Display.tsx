// The TV: a fixed 16:9 Broadway stage that scales as one unit, read from about 3 m. The host bar shows only in PC control.
import { useEffect } from "react";
import { navigate, useRoom } from "../../lib.ts";
import { Centered, GoneScreen, primaryAction, takeAction, useReactionFloats } from "../../ui.tsx";
import { Solo } from "../solo/Solo.tsx";
import { Stage } from "./Stage.tsx";

export default function Display({ token }: { token: string }) {
  const [floats, pushFloat] = useReactionFloats();
  const { view, error, gone, connected, send } = useRoom(() => ({ type: "hello", role: "display", token }), undefined, pushFloat);

  useEffect(() => {
    if (gone?.redirect) navigate(gone.redirect, true);
  }, [gone]);

  // PC control: Space takes the next step.
  useEffect(() => {
    if (!view?.control) return;
    const onKey = (event: KeyboardEvent) => {
      const primary = primaryAction(view);
      if (event.code !== "Space" || !primary || primary.disabled || (event.target as HTMLElement).closest("button, input, textarea")) return;
      event.preventDefault();
      takeAction(view, send);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [view, send]);

  if (gone && !gone.redirect) return <GoneScreen gone={gone} />;
  if (!view) return <Centered>{error ?? (connected ? "Loading…" : "Connecting…")}</Centered>;
  if (view.mode === "solo") return <Solo view={view} send={send} error={error} />;
  return <Stage view={view} send={send} error={error} connected={connected} floats={floats} />;
}
