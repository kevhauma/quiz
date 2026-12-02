// The TV. Sized in vw so it reads from about 3 m on any screen. Controls appear only in PC control.
import { useEffect } from "react";
import type { View } from "../../shared/protocol.ts";
import { navigate, useRoom } from "../lib.ts";
import { Avatar, Centered, Controls, GoneScreen, OptionNumber, optionColor, pointsLabel, primaryAction, Qr, Standings } from "../ui.tsx";

const Lobby = ({ view }: { view: View }) => (
  <div className="grid h-full grid-cols-[auto_1fr] gap-[4vw]">
    <div className="space-y-[1.5vw] text-center">
      <p className="text-[1.6vw]">Join at {view.joinUrl.replace(/^https?:\/\//, "").replace(/\/join\/.*/, "")} with code</p>
      <p className="font-mono text-[7vw] font-bold tracking-[0.15em]">{view.code}</p>
      <Qr text={view.joinUrl} className="mx-auto w-[18vw] p-[0.5vw]" />
      {view.remoteUrl && (
        <div className="mt-[2vw] space-y-[0.8vw] rounded border border-white/30 p-[1vw]">
          <p className="text-[1.2vw]">Quizmaster: scan with your phone to run the game from it</p>
          <Qr text={view.remoteUrl} className="mx-auto w-[10vw] p-[0.4vw]" />
        </div>
      )}
    </div>
    <div>
      <h1 className="mb-[1.5vw] text-[2.6vw] font-bold">{view.title}</h1>
      <p className="mb-[1vw] text-[1.6vw]">{view.players.length} / 16 players</p>
      <ul className="grid grid-cols-4 gap-[1.2vw]">
        {view.players.map((p) => (
          <li key={p.id} className="flex items-center gap-[0.8vw] text-[1.5vw]">
            <Avatar file={p.avatar} size={56} />
            {p.nickname}
          </li>
        ))}
      </ul>
    </div>
  </div>
);

const Question = ({ view }: { view: View }) => {
  const reveal = view.reveal;
  return (
    <div className="grid h-full grid-cols-[1fr_auto] gap-[3vw]">
      <div>
        <p className="text-[1.4vw] opacity-70">
          Question {view.index + 1} of {view.total}
        </p>
        <h1 className="mb-[2vw] text-[3vw] font-bold leading-tight">{view.question?.text}</h1>
        <ol className={`grid gap-[0.8vw] ${(view.question?.options.length ?? 0) > 6 ? "grid-cols-2" : ""}`}>
          {view.question?.options.map((text, i) => {
            const result = reveal?.options[i];
            const dim = result && result.points <= 0;
            return (
              <li key={i} className={`flex items-center gap-[1vw] rounded border-[0.25vw] p-[0.6vw] text-[2vw] ${dim ? "opacity-40" : ""}`} style={{ borderColor: optionColor(i) }}>
                <OptionNumber i={i} />
                <span className="flex-1">{text}</span>
                {result && (
                  <>
                    <span className="text-[1.3vw] opacity-80">{result.picks} {result.picks === 1 ? "pick" : "picks"}</span>
                    {result.points !== 0 && <span className="font-bold">{pointsLabel(result.points)}</span>}
                  </>
                )}
              </li>
            );
          })}
        </ol>
        {!reveal && (
          <p className="mt-[1.5vw] text-[1.4vw]">
            {view.players.filter((p) => p.answered).length} of {view.players.length} answered
          </p>
        )}
      </div>
      {reveal && (
        <aside className="w-[38vw] text-[1.5vw]">
          <h2 className="mb-[1vw] font-bold">Scores after question {view.index + 1}</h2>
          <Standings rows={reveal.standings} />
        </aside>
      )}
    </div>
  );
};

const Podium = ({ view }: { view: View }) => {
  const rows = view.podium ?? [];
  return (
    <div className="space-y-[2vw]">
      <h1 className="text-[3vw] font-bold">Final scores</h1>
      <ol className="flex items-end justify-center gap-[3vw]">
        {rows.slice(0, 3).map((s) => (
          <li key={s.id} className="text-center text-[2vw]">
            <Avatar file={s.avatar} size={s.rank === 1 ? 160 : 120} />
            <p className="font-bold">{s.nickname}</p>
            <p>
              #{s.rank} · {s.score}
            </p>
          </li>
        ))}
      </ol>
      {rows.length > 3 && (
        <div className="mx-auto max-w-[50vw] text-[1.4vw]">
          <Standings rows={rows.slice(3)} showGain={false} />
        </div>
      )}
    </div>
  );
};

export default function Display({ token }: { token: string }) {
  const { view, error, gone, connected, send } = useRoom(() => ({ type: "hello", role: "display", token }));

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
      send({ type: "host", action: primary.action });
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [view, send]);

  if (gone && !gone.redirect) return <GoneScreen gone={gone} />;
  if (!view) return <Centered>{error ?? (connected ? "Loading…" : "Connecting…")}</Centered>;

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-white">
      <div className="flex-1 p-[3vw]">
        {view.phase === "lobby" && <Lobby view={view} />}
        {(view.phase === "question" || view.phase === "reveal") && <Question view={view} />}
        {view.phase === "podium" && <Podium view={view} />}
      </div>
      {!connected && <p className="bg-amber-400 p-2 text-center text-slate-950">Reconnecting…</p>}
      {view.control && (
        <footer className="flex items-center justify-between gap-4 border-t border-white/20 px-[3vw] py-3">
          <span>{error ?? view.title}</span>
          <Controls view={view} send={send} />
        </footer>
      )}
    </div>
  );
}
