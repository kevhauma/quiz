import type { ClientMessage, View } from "../../../shared/protocol.ts";
import { OptionNumber, ordinal, signed } from "../../ui.tsx";

// The vote on the quizmaster's phone: every answer with its votes. Place gives the next free prize (tap again to take
// it back); a penalised answer stays on every screen with its minus.
export const VoteMini = ({ view, send }: { view: View; send: (m: ClientMessage) => void }) => {
  const free = view.question?.free;
  if (!free) return null;
  const judge = (verdict: "place" | "penalty", answer: number) => send({ type: "judge", verdict, answer });
  return (
    <>
      <p className="meta">
        Question {view.index + 1} of {view.total} · pick the winners
      </p>
      <p className="q">{view.question?.text}</p>
      <ol>
        {view.answers?.map((a, i) => (
          <li key={i}>
            <OptionNumber i={i} />
            <span className="flex-1">{a.text}</span>
            <span className="meta">{a.votes}</span>
            <button className="mq-pill" type="button" aria-pressed={a.place !== null} disabled={a.penalised} onClick={() => judge("place", i)}>
              {a.place === null ? "Place" : `${ordinal(a.place + 1)} ${signed(free.prizes[a.place] ?? 0)}`}
            </button>
            {free.penalty > 0 && (
              <button className="mq-pill" type="button" aria-pressed={a.penalised} aria-label={`Penalise ${a.text}`} disabled={a.place !== null} onClick={() => judge("penalty", i)}>
                {signed(-free.penalty)}
              </button>
            )}
          </li>
        ))}
      </ol>
    </>
  );
};
