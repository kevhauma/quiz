// A solo quick quiz on one screen: answer → instant reveal → Next → final score, with Play again.
import { useState } from "react";
import { api, navigate, type ApiError } from "../../lib.ts";
import { Button, Centered, Link, PhonePage, Sign, takeAction } from "../../ui.tsx";
import { AnswerChoices } from "../player/AnswerChoices.tsx";
import { PlayerHeader } from "../player/PlayerHeader.tsx";
import { RevealResult } from "../player/RevealResult.tsx";
import { remembered } from "../quizzes/QuickQuiz.tsx";
import type { Links } from "../quizzes/Quizzes.tsx";
import type { ClientMessage, View } from "../../../shared/protocol.ts";

export const Solo = ({ view, send, error }: { view: View; send: (m: ClientMessage) => void; error: string | null }) => {
  const [restartError, setRestartError] = useState<string | null>(null);
  const [restarting, setRestarting] = useState(false);
  const me = view.players.find((p) => p.id === view.you?.id);
  if (!me || !view.you) return <Centered>Loading…</Centered>;
  const { pick, gain, score, right } = view.you;
  const answer = view.reveal?.options.reduce((best, option) => (option.points > best.points ? option : best));

  // The finished solo game is the running room, so replacing it is the point.
  const playAgain = async () => {
    setRestarting(true);
    setRestartError(null);
    const choices = remembered();
    try {
      const links = await api<Links>("/api/rooms/quick", { method: "POST", body: { ...choices, mode: "solo", replace: true } });
      navigate(links.displayUrl);
    } catch (e) {
      setRestartError((e as ApiError).message);
      setRestarting(false);
    }
  };

  return (
    <PhonePage className={view.phase === "podium" ? "is-settled" : ""}>
      <PlayerHeader me={me} score={score} />

      {view.phase === "question" && <AnswerChoices view={view} pick={pick} send={send} />}

      {view.phase === "reveal" && (
        <>
          <RevealResult view={view} pick={pick} standing={null} me={me} />
          {gain <= 0 && answer && <p className="hint">Answer: {answer.text}</p>}
          <Button primary onClick={() => takeAction(view, send)}>{view.index + 1 >= view.total ? "Final score" : "Next"}</Button>
        </>
      )}

      {view.phase === "podium" && (
        <>
          <Sign>
            <h2>{score} points</h2>
          </Sign>
          <p className="hint">{right} of {view.total} right</p>
          {restartError && <p className="mq-err" role="alert">{restartError}</p>}
          <Button primary disabled={restarting} onClick={playAgain}>{restarting ? "Fetching questions…" : "Play again"}</Button>
          <Link to="/quizzes" className="wk-btn">Back</Link>
        </>
      )}

      {error && <p className="mq-err" role="alert">{error}</p>}
    </PhonePage>
  );
};
