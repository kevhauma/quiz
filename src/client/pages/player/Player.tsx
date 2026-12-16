// A player's phone: join (nickname + avatar) → waiting → answer → reveal + scoreboard → podium.
import { storage, useRoom } from "../../lib.ts";
import { Centered, GoneScreen, PhonePage, ReactionBar, ReactionFloats, useCurtain, useReactionFloats, useReveal } from "../../ui.tsx";
import { AlreadyStarted } from "./AlreadyStarted.tsx";
import { AnswerChoices } from "./AnswerChoices.tsx";
import { FreeAnswer } from "./FreeAnswer.tsx";
import { JoinForm } from "./JoinForm.tsx";
import { LobbyWait } from "./LobbyWait.tsx";
import { LookAtScreen } from "./LookAtScreen.tsx";
import { PlayerHeader } from "./PlayerHeader.tsx";
import { PodiumResult } from "./PodiumResult.tsx";
import { RevealResult } from "./RevealResult.tsx";
import { StandingsResult } from "./StandingsResult.tsx";
import { VoteChoices } from "./VoteChoices.tsx";
import type { View } from "../../../shared/protocol.ts";

// The curtain shuts whenever the quizmaster opens or closes a question, or confirms a vote.
const curtainKey = (view: View | null) => (view?.phase === "question" || view?.phase === "vote" || view?.phase === "reveal" ? `${view.phase}:${view.index}` : null);

export default function Player({ code }: { code: string }) {
  const key = `quiz:device:${code}`;
  const [floats, pushFloat] = useReactionFloats();
  const { view: live, error, gone, send } = useRoom(
    () => ({ type: "hello", role: "player", code, deviceToken: storage.get(key) }),
    (deviceToken) => storage.set(key, deviceToken),
    pushFloat,
    (next) => curtainKey(next) !== null,
  );
  const [view, shut] = useCurtain(live, curtainKey(live));
  const reveal = useReveal(!shut && (view?.phase === "reveal" || view?.phase === "standings") ? `${view.phase}:${view.index}` : null);

  if (gone) return <GoneScreen gone={gone} />;
  if (!view) return <Centered>{error ?? "Connecting…"}</Centered>;

  const me = view.players.find((p) => p.id === view.you?.id);
  if (!me)
    return (
      <PhonePage>
        {view.phase === "lobby" ? <JoinForm view={view} send={send} error={error} /> : <AlreadyStarted title={view.title} />}
      </PhonePage>
    );

  const pick = view.you?.pick ?? null;
  const standing = view.you?.standing;
  return (
    <PhonePage className={view.phase === "podium" ? "is-settled" : reveal} shut={shut}>
      <ReactionFloats floats={floats} />
      <PlayerHeader me={me} score={view.you?.score ?? 0} />

      {view.phase === "lobby" && <LobbyWait avatar={me.avatar} />}

      {view.phase === "picture" && <LookAtScreen view={view} />}

      {view.phase === "question" && view.question && (view.question.free ? <FreeAnswer view={view} send={send} /> : <AnswerChoices view={view} pick={pick} send={send} />)}

      {view.phase === "vote" && <VoteChoices view={view} send={send} />}

      {(view.phase === "question" || view.phase === "vote") && error && <p className="mq-err" role="alert">{error}</p>}

      {view.phase === "reveal" && view.reveal && <RevealResult view={view} pick={pick} standing={standing} me={me} />}

      {view.phase === "standings" && view.standings && <StandingsResult rows={view.standings} standing={standing} me={me} />}

      {view.phase === "podium" && view.podium && <PodiumResult view={view} standing={standing} me={me} />}

      {view.phase !== "lobby" && view.reactions.length > 0 && <ReactionBar reactions={view.reactions} send={send} />}
    </PhonePage>
  );
}
