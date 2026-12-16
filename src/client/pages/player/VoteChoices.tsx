import type { ClientMessage, View } from "../../../shared/protocol.ts";
import { optStyle, Sign, signed } from "../../ui.tsx";
import { AnswerButton } from "./AnswerButton.tsx";

// The vote: every answer, anonymous. Tap to vote, tap again to take it back. Your own and penalised answers can't be
// voted for (votes already on a penalised answer stay).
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
          a.yours || a.penalised ? (
            <li key={i}>
              <div className={`tix ${a.yours ? "closed" : ""}`} style={optStyle(i)}>
                <span className="chip">{i + 1}</span>
                <span className="txt">{a.text}</span>
                <span className="tag">{[a.yours && "Yours", a.voted && "Voted"].filter(Boolean).join(" · ")}</span>
                {a.penalised && <span className="minus">{signed(-(view.question?.free?.penalty ?? 0))}</span>}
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
