// The quizmaster's phone in phone control: the same controls as the TV, plus a mini view of the current phase.
import { useEffect } from "react";
import { navigate, useRoom } from "../lib.ts";
import { Centered, Controls, GoneScreen, Link, OptionNumber, pointsLabel, Standings } from "../ui.tsx";

export default function Remote({ token }: { token: string }) {
  const { view, error, gone, connected, send } = useRoom(() => ({ type: "hello", role: "remote", token }));

  useEffect(() => {
    if (gone?.redirect) navigate(gone.redirect, true);
  }, [gone]);

  if (gone && !gone.redirect) return <GoneScreen gone={gone} />;
  if (!view) return <Centered>{error ?? (connected ? "Loading…" : "Connecting…")}</Centered>;

  const answered = view.players.filter((p) => p.answered).length;
  return (
    <main className="mx-auto min-h-screen max-w-md space-y-4 bg-slate-950 p-4 text-white">
      <header className="flex justify-between text-sm">
        <span>
          {view.title} · code <b className="font-mono">{view.code}</b>
        </span>
        <Link to="/quizzes">My quizzes</Link>
      </header>
      {!connected && <p className="rounded bg-amber-400 p-2 text-slate-950">Reconnecting…</p>}

      <section className="space-y-2 rounded border border-white/20 p-3">
        {view.phase === "lobby" && <p>{view.players.length} players in the lobby. {view.players.map((p) => p.nickname).join(", ")}</p>}
        {(view.phase === "question" || view.phase === "reveal") && (
          <>
            <p className="text-sm opacity-70">
              Question {view.index + 1} of {view.total}
              {view.phase === "question" && ` · ${answered} of ${view.players.length} answered`}
            </p>
            <p className="font-bold">{view.question?.text}</p>
            <ol className="space-y-1">
              {view.question?.options.map((text, i) => (
                <li key={i} className="flex items-center gap-2">
                  <OptionNumber i={i} />
                  <span className="flex-1">{text}</span>
                  {view.reveal && <span>{view.reveal.options[i]?.picks} · {pointsLabel(view.reveal.options[i]?.points ?? 0)}</span>}
                </li>
              ))}
            </ol>
          </>
        )}
        {view.reveal && <Standings rows={view.reveal.standings} />}
        {view.podium && <Standings rows={view.podium} showGain={false} />}
      </section>

      {error && <p className="text-amber-300">{error}</p>}
      {view.control ? <Controls view={view} send={send} /> : <p>Waiting for control…</p>}
    </main>
  );
}
