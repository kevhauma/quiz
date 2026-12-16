import type { CSSProperties } from "react";
import type { ClientMessage, View } from "../../../shared/protocol.ts";
import { optStyle, ordinal, signed } from "../../ui.tsx";
import { QuestionSign } from "./QuestionSign.tsx";

// The vote on the TV: the answers, anonymous. In PC control the TV is the quizmaster's, so it also shows the vote
// counts and takes the picks: a place for the next free prize, or the penalty.
export const VoteStage = ({ view, send }: { view: View; send: (m: ClientMessage) => void }) => {
  const answers = (view.answers ?? []).map((answer, index) => ({ ...answer, index }));
  const free = view.question?.free;
  const oneColumn = answers.length <= 6 && !!view.question?.image;
  const judge = (verdict: "place" | "penalty", answer: number) => send({ type: "judge", verdict, answer });
  return (
    <>
      <QuestionSign view={view} />
      <ol className={`mq-tix mq-vote ${view.control ? "judging" : ""} ${oneColumn ? "one" : ""}`} style={{ "--rows": oneColumn ? answers.length : Math.ceil(answers.length / 2) } as CSSProperties}>
        {answers.map((a) => (
          <li key={a.index} className="tix" style={optStyle(a.index)}>
            <span className="chip">{a.index + 1}</span>
            <span className={`txt ${a.text.length > 40 ? "long" : ""}`}>{a.text}</span>
            {!view.control && free && a.penalised && <span className="minus">{signed(-free.penalty)}</span>}
            {view.control && free && (
              <span className="judge">
                <span className="votes">{a.votes === 1 ? "1 vote" : `${a.votes} votes`}</span>
                <button className="mq-btn" type="button" aria-pressed={a.place !== null} disabled={a.penalised} onClick={() => judge("place", a.index)}>
                  {a.place === null ? "Place" : `${ordinal(a.place + 1)} ${signed(free.prizes[a.place] ?? 0)}`}
                </button>
                {free.penalty > 0 && (
                  <button className="mq-btn" type="button" aria-pressed={a.penalised} disabled={a.place !== null} onClick={() => judge("penalty", a.index)}>
                    {signed(-free.penalty)}
                  </button>
                )}
              </span>
            )}
          </li>
        ))}
      </ol>
    </>
  );
};
