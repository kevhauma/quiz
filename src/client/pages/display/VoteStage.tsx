import type { CSSProperties } from "react";
import type { ClientMessage, View } from "../../../shared/protocol.ts";
import { optStyle, voteStamp } from "../../ui.tsx";
import { QuestionSign } from "./QuestionSign.tsx";

// The vote on the TV: the answers, anonymous, a penalised one stamped X. In PC control the TV is the quizmaster's, so it
// also shows the vote counts, and each answer's stamp is a button that steps through the free places, X and back.
export const VoteStage = ({ view, send }: { view: View; send: (m: ClientMessage) => void }) => {
  const answers = (view.answers ?? []).map((answer, index) => ({ ...answer, index, stamp: voteStamp(answer) }));
  const oneColumn = answers.length <= 6 && !!view.question?.image;
  return (
    <>
      <QuestionSign view={view} />
      <ol className={`mq-tix mq-vote ${view.control ? "judging" : ""} ${oneColumn ? "one" : ""}`} style={{ "--rows": oneColumn ? answers.length : Math.ceil(answers.length / 2) } as CSSProperties}>
        {answers.map((a) => (
          <li key={a.index} className="tix" style={optStyle(a.index)}>
            <span className="chip">{a.index + 1}</span>
            <span className={`txt ${a.text.length > 40 ? "long" : ""}`}>{a.text}</span>
            {!view.control && a.penalised && (
              <span className="seal" data-stamp="x" aria-label="Penalty">
                X
              </span>
            )}
            {view.control && (
              <span className="judge">
                <span className="votes">{a.votes === 1 ? "1 vote" : `${a.votes} votes`}</span>
                <button className="seal" type="button" data-stamp={a.stamp?.kind} aria-label={`${a.text}: ${a.penalised ? "penalty" : (a.stamp?.text ?? "no place")}`} onClick={() => send({ type: "judge", answer: a.index })}>
                  {a.stamp?.text ?? "Place"}
                </button>
              </span>
            )}
          </li>
        ))}
      </ol>
    </>
  );
};
