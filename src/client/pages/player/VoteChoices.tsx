import type { ClientMessage, View } from "../../../shared/protocol.ts";
import { optStyle, Sign } from "../../ui.tsx";
import { AnswerButton } from "./AnswerButton.tsx";

// The vote: every answer, anonymous. Tap to vote, tap again to take it back. Your own answer can't be voted for.
export const VoteChoices = ({ view, send }: { view: View; send: (m: ClientMessage) => void }) => {
  const answers = view.answers ?? [];
  const cap = view.you?.voteCap ?? 0;
  const used = answers.filter((a) => a.voted).length;
  return (
    <>
      <Sign>
        <h2>{view.question?.text}</h2>
      </Sign>
      <p className="hint">{cap === 1 ? "Vote for the best answer." : `Vote for the best answers: ${used} of ${cap} votes used.`}</p>
      <ol className="opts">
        {answers.map((a, i) =>
          a.yours ? (
            <li key={i}>
              <div className="tix closed" style={optStyle(i)}>
                <span className="chip">{i + 1}</span>
                <span className="txt">{a.text}</span>
                <span className="tag">Yours</span>
              </div>
            </li>
          ) : (
            <li key={i}>
              <AnswerButton text={a.text} index={i} picked={a.voted} onPick={() => send({ type: "vote", answer: i })} />
            </li>
          ),
        )}
      </ol>
      <p className="hint">The quizmaster picks the winners.</p>
    </>
  );
};
