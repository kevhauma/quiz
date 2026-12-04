// The TV: a fixed 16:9 Broadway stage that scales as one unit, read from about 3 m. The host bar shows only in PC control.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { ClientMessage, View } from "../../shared/protocol.ts";
import { navigate, useRoom } from "../lib.ts";
import { playCue, unlockSound } from "../sound.ts";
import { Avatar, Centered, endRoom, GoneScreen, Mirror, optStyle, primaryAction, Qr, ReactionFloats, scoreKind, signed, Standings, switchMode, takeAction, useReactionFloats, useReveal } from "../ui.tsx";

const SEATS = 16;

const speaker = <path d="M3 9v6h4l5 4V5L7 9H3z" fill="currentColor" />;
const SpeakerOn = <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">{speaker}<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
const SpeakerOff = <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">{speaker}<path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;

const Proscenium = () => (
  <>
    <div className="mq-set" aria-hidden="true">
      <i className="mq-floor" />
    </div>
    <div className="mq-pro" aria-hidden="true">
      <i className="drape dl" />
      <i className="drape dr" />
      <i className="tie tl" />
      <i className="tie tr" />
      <i className="pil pl" />
      <i className="pil pr" />
      <i className="val" />
    </div>
  </>
);

const HangingSign = ({ children, plaque }: { children: ReactNode; plaque?: ReactNode }) => (
  <div className="mq-hang">
    <i className="mq-chain cl" aria-hidden="true" />
    <i className="mq-chain cr" aria-hidden="true" />
    <div className="mq-sign mq-frame">
      <div className="in">{children}</div>
      {plaque && <span className="mq-plaque">{plaque}</span>}
    </div>
  </div>
);

const QuestionSign = ({ view }: { view: View }) => (
  <HangingSign plaque={`Question ${view.index + 1} of ${view.total}`}>
    <h2 className={(view.question?.text.length ?? 0) > 70 ? "long" : ""}>{view.question?.text}</h2>
  </HangingSign>
);

const Answers = ({ view }: { view: View }) => {
  const options = view.question?.options ?? [];
  const oneColumn = view.reveal && options.length <= 6;
  return (
    <ol className="mq-tix" style={{ "--rows": oneColumn ? options.length : Math.ceil(options.length / 2) } as CSSProperties}>
      {options.map((text, i) => {
        const result = view.reveal?.options[i];
        return (
          <li key={i} className="tix" style={optStyle(i)} data-score={result && scoreKind(result.points)}>
            <span className="chip">{i + 1}</span>
            <span className={`txt ${text.length > 40 ? "long" : ""}`}>{text}</span>
            {result && (
              <>
                <span className="picks" aria-label={`${result.pickers.length} picked this`}>
                  {result.pickers.map((file, n) => (
                    <Avatar key={n} file={file} />
                  ))}
                  <b>{result.pickers.length}</b>
                </span>
                <span className="stamp">{signed(result.points)}</span>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
};

const Cast = ({ view }: { view: View }) => (
  <ul className={`mq-cast ${view.players.length > 10 ? "crowd" : ""}`}>
    {view.players.map((p) => (
      <li key={p.id} className={`${p.answered ? "lit" : ""} ${p.connected ? "" : "away"}`}>
        <Mirror file={p.avatar} />
        <span className="nm">{p.nickname}</span>
        <span className="sr-only">{p.answered ? "has answered" : "has not answered"}</span>
        {!p.connected && <span className="away-tag">reconnecting</span>}
      </li>
    ))}
  </ul>
);

const Lobby = ({ view }: { view: View }) => (
  <>
    <HangingSign plaque={`Join at ${view.joinUrl.replace(/^https?:\/\//, "").replace(/\/join\/.*/, "")}`}>
      <p className="mq-code" aria-label={`Room code ${view.code.split("").join(" ")}`}>
        {view.code}
      </p>
    </HangingSign>
    <div className="mq-lobby">
      <div className="mq-qr">
        <Qr text={view.joinUrl} />
        <span>Scan to join</span>
      </div>
      <ul className="mq-seats" aria-label="Seats">
        {Array.from({ length: SEATS }, (_, i) => view.players[i]).map((p, i) =>
          p ? (
            <li key={p.id} className={p.connected ? "" : "away"}>
              <Mirror file={p.avatar} lit />
              <span className="nm">{p.nickname}</span>
            </li>
          ) : (
            <li key={`empty-${i}`} className="empty" aria-hidden="true">
              <Mirror />
            </li>
          ),
        )}
        <li className="mq-count">
          {view.players.length} of {SEATS} seats taken
        </li>
      </ul>
      {view.remoteUrl ? (
        <div className="mq-qr small">
          <Qr text={view.remoteUrl} />
          <span>Quizmaster: scan to run the game from your phone</span>
        </div>
      ) : (
        <span />
      )}
    </div>
  </>
);

const Podium = ({ view }: { view: View }) => {
  const rows = view.podium ?? [];
  const rest = rows.slice(3);
  // Second, first, third, as on a podium.
  const steps = [rows[1] && { s: rows[1], place: 2 }, rows[0] && { s: rows[0], place: 1 }, rows[2] && { s: rows[2], place: 3 }].filter(Boolean) as { s: (typeof rows)[0]; place: number }[];
  return (
    <>
      <HangingSign plaque="Final scores">
        <h2>{view.title}</h2>
      </HangingSign>
      <div className={`mq-podium ${rest.length ? "with-rest" : ""}`}>
        <ol className="mq-steps">
          {steps.map(({ s, place }) => (
            <li key={s.id} className={`p${place}`}>
              <Mirror file={s.avatar} lit />
              <span className="nm">{s.nickname}</span>
              <span className="pts">{s.score}</span>
              <span className="block">{s.rank}</span>
            </li>
          ))}
        </ol>
        {rest.length > 0 && (
          <div className="mq-rest">
            <Standings rows={rest} title="The rest of the cast" final />
          </div>
        )}
      </div>
    </>
  );
};

const HostBar = ({ view, send, error }: { view: View; send: (m: ClientMessage) => void; error: string | null }) => {
  const primary = primaryAction(view);
  return (
    <div className="mq-bar">
      <span className="ttl">{view.title}</span>
      {error ? (
        <span className="err" role="alert">{error}</span>
      ) : (
        view.phase === "question" && (
          <span>
            {view.players.filter((p) => p.answered).length} of {view.players.length} have answered
          </span>
        )
      )}
      <span className="sp" />
      <button className="mq-btn" type="button" onClick={() => switchMode(view, send)}>
        Phone control
      </button>
      <button className="mq-btn" type="button" onClick={() => endRoom(send)}>
        End room
      </button>
      {primary && (
        <button className="mq-btn go" type="button" disabled={primary.disabled} onClick={() => takeAction(view, send)}>
          {primary.label} <kbd>Space</kbd>
        </button>
      )}
    </div>
  );
};

export const Stage = ({ view, send, error, connected, floats }: { view: View; send: (m: ClientMessage) => void; error: string | null; connected: boolean; floats: { id: number; emoji: string; x: number }[] }) => {
  const reveal = useReveal(view.phase === "reveal" ? view.index : null);
  const [muted, setMuted] = useState(false);

  // A user gesture anywhere unlocks audio (the host's clicks in PC control); the speaker button covers phone control.
  useEffect(() => {
    addEventListener("pointerdown", unlockSound);
    addEventListener("keydown", unlockSound);
    return () => {
      removeEventListener("pointerdown", unlockSound);
      removeEventListener("keydown", unlockSound);
    };
  }, []);

  const lastCue = useRef("");
  useEffect(() => {
    const key = `${view.phase}:${view.index}`;
    if (key === lastCue.current) return;
    lastCue.current = key;
    if (muted) return;
    if (view.phase === "question") playCue("question");
    else if (view.phase === "reveal") playCue("reveal");
    else if (view.phase === "podium") playCue("podium");
  }, [view.phase, view.index, muted]);

  const count = view.question?.options.length ?? 0;
  const size = view.phase === "reveal" ? "compact" : count > 12 ? "tight many" : count > 6 ? "compact many" : "";
  return (
    <div className="tv-fit">
      <div className="tv">
        <div className={`scr bw ${view.control ? "has-bar" : ""} ${view.phase === "podium" ? "is-settled" : reveal}`}>
          <Proscenium />
          <div className={`stage ${view.phase} ${size}`}>
            {view.phase === "lobby" && <Lobby view={view} />}
            {view.phase === "question" && (
              <>
                <QuestionSign view={view} />
                <Answers view={view} />
                <Cast view={view} />
              </>
            )}
            {view.phase === "reveal" && view.reveal && (
              <>
                <QuestionSign view={view} />
                <div className={`mq-split ${count > 6 ? "many" : ""}`}>
                  <Answers view={view} />
                  <div className="mq-inner">
                    <Standings rows={view.reveal.standings} title="The standings" />
                    <i className="mq-curtain l" aria-hidden="true" />
                    <i className="mq-curtain r" aria-hidden="true" />
                  </div>
                </div>
              </>
            )}
            {view.phase === "podium" && <Podium view={view} />}
          </div>
          {view.control && <HostBar view={view} send={send} error={error} />}
          {view.remoteUrl && view.phase !== "lobby" && (
            <div className="mq-wait">
              <span className="mq-plaque">Waiting for the host</span>
              <div className="mq-qr small">
                <Qr text={view.remoteUrl} />
                <span>Quizmaster: scan to take over</span>
              </div>
            </div>
          )}
          {!connected && <span className="mq-plaque mq-flag">Reconnecting…</span>}
          <button
            className="mq-sound"
            type="button"
            aria-pressed={!muted}
            aria-label={muted ? "Turn sound on" : "Turn sound off"}
            onClick={() => {
              unlockSound();
              setMuted((m) => !m);
            }}
          >
            {muted ? SpeakerOff : SpeakerOn}
          </button>
          <ReactionFloats floats={floats} />
        </div>
      </div>
    </div>
  );
};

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
  return <Stage view={view} send={send} error={error} connected={connected} floats={floats} />;
}
