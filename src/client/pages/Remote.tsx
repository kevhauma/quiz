// The quizmaster's phone in phone control: the same controls as the TV, plus a mini view of the current phase.
import { useEffect } from "react";
import { navigate, useRoom } from "../lib.ts";
import { Centered, endRoom, GoneScreen, Link, Mirror, OptionNumber, PhonePage, pointsLabel, primaryAction, Standings, switchMode } from "../ui.tsx";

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
        {view.phase === "lobby" && (
          <>
            <p className="meta">{view.players.length} of 16 players in the lobby</p>
            <div className="flex flex-wrap gap-[2.4cqw]">
              {view.players.map((p) => (
                <span key={p.id} className="[--m:12cqw]" title={p.nickname}>
                  <Mirror file={p.avatar} lit />
                </span>
              ))}
            </div>
            {view.players.length > 0 && <p className="m-0">{view.players.map((p) => p.nickname).join(", ")}</p>}
          </>
        )}
        {(view.phase === "question" || view.phase === "reveal") && (
          <>
            <p className="meta">
              Question {view.index + 1} of {view.total}
              {view.phase === "question" && ` · ${answered} of ${view.players.length} answered`}
            </p>
            <p className="q">{view.question?.text}</p>
            <ol>
              {view.question?.options.map((text, i) => {
                const result = view.reveal?.options[i];
                return (
                  <li key={i} className={result?.points === 0 ? "dim" : ""}>
                    <OptionNumber i={i} />
                    <span className="flex-1">{text}</span>
                    {result && (
                      <span className="meta">
                        {result.pickers.length} · {pointsLabel(result.points)}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </section>
      {view.reveal && <Standings rows={view.reveal.standings} />}
      {view.podium && <Standings rows={view.podium} final />}

      {error && <p className="mq-err" role="alert">{error}</p>}
      <div className="mq-sticky">
        {view.control ? (
          <>
            {primary && (
              <button className="mq-go" type="button" disabled={primary.disabled} onClick={() => send({ type: "host", action: primary.action })}>
                {primary.label}
              </button>
            )}
            <div className="grid grid-cols-2 gap-[3cqw]">
              <button className="mq-go ghost" type="button" onClick={() => switchMode(view, send)}>
                {view.mode === "pc" ? "Phone control" : "PC control"}
              </button>
              <button className="mq-go ghost" type="button" onClick={() => endRoom(send)}>
                End room
              </button>
            </div>
          </>
        ) : (
          <p className="note">Waiting for control…</p>
        )}
      </div>
    </PhonePage>
  );
}
