// The quizmaster's phone in phone control: the same controls as the TV, plus a mini view of the current phase.
import { useEffect } from "react";
import { navigate, useRoom } from "../../lib.ts";
import { Centered, GoneScreen, Link, PhonePage, primaryAction, Standings } from "../../ui.tsx";
import { LobbyMini } from "./LobbyMini.tsx";
import { QuestionMini } from "./QuestionMini.tsx";
import { StickyControls } from "./StickyControls.tsx";
import { VoteMini } from "./VoteMini.tsx";

export default function Remote({ token }: { token: string }) {
  const { view, error, gone, connected, send } = useRoom(() => ({ type: "hello", role: "remote", token }));

  useEffect(() => {
    if (gone?.redirect) navigate(gone.redirect, true);
  }, [gone]);

  if (gone && !gone.redirect) return <GoneScreen gone={gone} />;
  if (!view) return <Centered>{error ?? (connected ? "Loading…" : "Connecting…")}</Centered>;

  const answered = view.players.filter((p) => p.answered).length;
  const primary = primaryAction(view);
  return (
    <PhonePage className="is-settled">
      <header className="me">
        <b>{view.title}</b>
        <span className="pts">{view.code}</span>
      </header>
      <p className="note">
        <Link to="/quizzes">My quizzes</Link>
      </p>
      {!connected && <p className="mq-err">Reconnecting…</p>}

      <section className="mq-mini">
        {view.phase === "lobby" && <LobbyMini players={view.players} />}
        {(view.phase === "picture" || view.phase === "question" || view.phase === "reveal") && <QuestionMini view={view} answered={answered} />}
        {view.phase === "vote" && <VoteMini view={view} send={send} />}
        {view.phase === "standings" && <p className="meta">Standings after question {view.index + 1} of {view.total}</p>}
      </section>
      {view.standings && <Standings rows={view.standings} />}
      {view.podium && <Standings rows={view.podium} final />}

      {error && <p className="mq-err" role="alert">{error}</p>}
      <div className="mq-sticky">
        <StickyControls view={view} send={send} primary={primary} />
      </div>
    </PhonePage>
  );
}
