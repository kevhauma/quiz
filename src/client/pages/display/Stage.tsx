import { useEffect, useRef, useState } from "react";
import type { ClientMessage, View } from "../../../shared/protocol.ts";
import { playCue, unlockSound } from "../../sound.ts";
import { Countdown, ReactionFloats, TimerBar, useReveal } from "../../ui.tsx";
import { HostBar } from "./HostBar.tsx";
import { HostHandoff } from "./HostHandoff.tsx";
import { Lobby } from "./Lobby.tsx";
import { Picture } from "./Picture.tsx";
import { Podium } from "./Podium.tsx";
import { Proscenium } from "./Proscenium.tsx";
import { QuestionStage } from "./QuestionStage.tsx";
import { ReconnectingFlag } from "./ReconnectingFlag.tsx";
import { RevealStage } from "./RevealStage.tsx";
import { SoundButton } from "./SoundButton.tsx";
import { StandingsStage } from "./StandingsStage.tsx";
import { VoteStage } from "./VoteStage.tsx";

export const Stage = ({ view, send, error, connected, floats }: { view: View; send: (m: ClientMessage) => void; error: string | null; connected: boolean; floats: { id: number; emoji: string; x: number }[] }) => {
  const reveal = useReveal(view.phase === "reveal" || view.phase === "standings" ? `${view.phase}:${view.index}` : null);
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
    else if (view.phase === "reveal" || view.phase === "standings") playCue("reveal");
    else if (view.phase === "podium") playCue("podium");
  }, [view.phase, view.index, muted]);

  // The last float's id only changes when a new emoji arrives (expiry drops the oldest).
  const newestFloat = floats.at(-1)?.id;
  useEffect(() => {
    if (newestFloat !== undefined && !muted) playCue("emoji");
  }, [newestFloat]);

  useEffect(() => {
    if (view.nextImage) new Image().src = view.nextImage;
  }, [view.nextImage]);

  const answered = view.players.filter((p) => p.answered).length;
  const lastAnswered = useRef(answered);
  useEffect(() => {
    const rose = answered > lastAnswered.current;
    lastAnswered.current = answered;
    if (!rose || muted || view.phase !== "question") return;
    playCue(answered === view.players.length ? "allAnswered" : "answer");
  }, [answered]);

  const count = view.phase === "vote" ? (view.answers?.length ?? 0) : (view.question?.options.length ?? 0);
  // The small picture sits left of the answers, which then take the narrower two-column signs.
  const withPicture = !!view.question?.image && (view.phase === "question" || view.phase === "vote" || (view.phase === "reveal" && !view.standings));
  const size =
    view.phase === "reveal" && view.standings ? "compact"
    : view.phase !== "question" && view.phase !== "vote" && view.phase !== "reveal" ? ""
    : count > 12 ? "tight many"
    : count > 6 || withPicture ? "compact many"
    : "";
  return (
    <div className="tv-fit">
      <div className="tv">
        <div className={`scr bw ${view.control ? "has-bar" : ""} ${view.phase === "podium" ? "is-settled" : reveal}`}>
          <Proscenium meter={view.phase === "question" && view.players.length ? answered / view.players.length : undefined} />
          <div className={`stage ${view.phase} ${size} ${withPicture ? "with-pic" : ""}`}>
            {view.phase === "lobby" && <Lobby view={view} />}
            {view.phase === "question" && <QuestionStage view={view} />}
            {view.phase === "vote" && <VoteStage view={view} send={send} />}
            {view.phase === "reveal" && view.reveal && <RevealStage view={view} />}
            {view.phase === "standings" && <StandingsStage view={view} />}
            {view.phase === "podium" && <Podium view={view} />}
          </div>
          <Picture view={view} />
          {view.phase === "question" && <Countdown view={view} />}
          {view.phase === "question" && <TimerBar view={view} />}
          {view.control && <HostBar view={view} send={send} error={error} />}
          {view.remoteUrl && view.phase !== "lobby" && <HostHandoff remoteUrl={view.remoteUrl} />}
          {!connected && <ReconnectingFlag />}
          <SoundButton muted={muted} onToggle={() => setMuted((m) => !m)} />
          <ReactionFloats floats={floats} />
        </div>
      </div>
    </div>
  );
};
