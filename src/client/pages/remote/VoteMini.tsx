import type { ClientMessage, View } from "../../../shared/protocol.ts";
import { OptionNumber, voteStamp } from "../../ui.tsx";

// The vote on the quizmaster's phone: every answer with its votes. Each tap steps an answer through the free places, X
// for the penalty, and back.
export const VoteMini = ({ view, send }: { view: View; send: (m: ClientMessage) => void }) => (
  <>
    <p className="meta">
      Question {view.index + 1} of {view.total} · pick the winners
    </p>
    <p className="q">{view.question?.text}</p>
    <ol>
      {view.answers?.map((a, i) => {
        const stamp = voteStamp(a);
        return (
          <li key={i}>
            <OptionNumber i={i} />
            <span className="flex-1">{a.text}</span>
            <span className="meta">{a.votes}</span>
            <button className="mq-pill" type="button" data-stamp={stamp?.kind} aria-label={`${a.text}: ${a.penalised ? "penalty" : (stamp?.text ?? "no place")}`} onClick={() => send({ type: "judge", answer: i })}>
              {stamp?.text ?? "Place"}
            </button>
          </li>
        );
      })}
    </ol>
  </>
);
