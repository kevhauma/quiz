// A player's phone: join (nickname + avatar) → waiting → answer → reveal + scoreboard → podium.
import { useState } from "react";
import type { ClientMessage, View } from "../../shared/protocol.ts";
import { storage, useRoom } from "../lib.ts";
import { Avatar, Centered, GoneScreen, Icon, Mirror, Movement, optStyle, PhonePage, ReactionBar, ReactionFloats, scoreKind, Sign, signed, Standings, useReactionFloats, useReveal } from "../ui.tsx";

const JoinForm = ({ view, send, error }: { view: View; send: (m: ClientMessage) => void; error: string | null }) => {
  const [nickname, setNickname] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const taken = new Set(view.players.map((p) => p.avatar));
  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        if (avatar) send({ type: "join", nickname, avatar });
      }}
    >
      <Sign>
        <h2>{view.title}</h2>
      </Sign>
      <label className="mq-label">
        Nickname
        <input className="mq-input" value={nickname} maxLength={20} required autoFocus onChange={(event) => setNickname(event.target.value)} />
      </label>
      <fieldset className="m-0 border-0 p-0">
        <legend className="mq-label mb-[3cqw]">Avatar</legend>
        <div className="mq-avatars">
          {view.avatars.map((file) => (
            <button
              key={file}
              type="button"
              disabled={taken.has(file)}
              aria-pressed={avatar === file}
              aria-label={`Avatar ${file.replace(/\.\w+$/, "")}${taken.has(file) ? " (taken)" : ""}`}
              onClick={() => setAvatar(file)}
            >
              <Mirror file={file} />
            </button>
          ))}
        </div>
      </fieldset>
      {error && <p className="mq-err" role="alert">{error}</p>}
      <button className="mq-go" type="submit" disabled={!avatar || !nickname.trim()}>
        Join
      </button>
    </form>
  );
};

export default function Player({ code }: { code: string }) {
  const key = `quiz:device:${code}`;
  const [floats, pushFloat] = useReactionFloats();
  const { view, error, gone, send } = useRoom(
    () => ({ type: "hello", role: "player", code, deviceToken: storage.get(key) }),
    (deviceToken) => storage.set(key, deviceToken),
    pushFloat,
  );
  const reveal = useReveal(view?.phase === "reveal" ? view.index : null);

  if (gone) return <GoneScreen gone={gone} />;
  if (!view) return <Centered>{error ?? "Connecting…"}</Centered>;

  const me = view.players.find((p) => p.id === view.you?.id);
  if (!me)
    return (
      <PhonePage>
        {view.phase === "lobby" ? (
          <JoinForm view={view} send={send} error={error} />
        ) : (
          <>
            <Sign>
              <h2>{view.title}</h2>
            </Sign>
            <p className="note">This game has already started, so you can't join it any more.</p>
          </>
        )}
      </PhonePage>
    );

  const pick = view.you?.pick ?? null;
  const standing = view.you?.standing;
  return (
    <PhonePage className={view.phase === "podium" ? "is-settled" : reveal}>
      <ReactionFloats floats={floats} />
      <header className="me">
        <span className="pa">
          <Avatar file={me.avatar} />
        </span>
        <b>{me.nickname}</b>
        <span className="pts">{view.you?.score ?? 0}</span>
      </header>

      {view.phase === "lobby" && (
        <>
          <Mirror file={me.avatar} lit />
          <p className="big">You're in</p>
          <p className="note">Waiting for the quizmaster to start.</p>
        </>
      )}

      {view.phase === "question" && view.question && (
        <>
          <Sign>
            <h2>{view.question.text}</h2>
          </Sign>
          <ol className="opts">
            {view.question.options.map((text, i) => (
              <li key={i}>
                <button type="button" className="tix" style={optStyle(i)} aria-pressed={pick === i} onClick={() => send({ type: "pick", option: i })}>
                  <span className="chip">{i + 1}</span>
                  <span className="txt">{text}</span>
                  <span className="tick">{Icon.check}</span>
                </button>
              </li>
            ))}
          </ol>
          <p className="hint">
            Question {view.index + 1} of {view.total}. Change your pick until the host closes it.
          </p>
        </>
      )}

      {view.phase === "reveal" && view.reveal && (
        <>
          {pick === null ? (
            <Sign>
              <h2>No answer this time: 0 points</h2>
            </Sign>
          ) : (
            <div className="tix mine" style={optStyle(pick)} data-score={scoreKind(standing?.gain ?? 0)}>
              <span className="chip">{pick + 1}</span>
              <span className="txt">{view.question?.options[pick]}</span>
              <span className="stamp">{signed(standing?.gain ?? 0)}</span>
            </div>
          )}
          {standing && (
            <p className="line">
              <span>
                Total<strong>{standing.score}</strong>
              </span>
              <span>
                Rank<strong>{standing.rank}</strong>
              </span>
              <Movement s={standing} />
            </p>
          )}
          <Standings rows={view.reveal.standings} highlight={me.id} />
        </>
      )}

      {view.phase === "podium" && view.podium && (
        <>
          <Sign>
            <h2>You finished #{standing?.rank}</h2>
          </Sign>
          <Standings rows={view.podium} highlight={me.id} final />
        </>
      )}

      {view.phase !== "lobby" && <ReactionBar send={send} />}
    </PhonePage>
  );
}
