import { Icon, ordinal, voteStamp } from "../../ui.tsx";
import type { FreeQuestion } from "../../../shared/protocol.ts";
import { useIssues } from "./issues.tsx";

// A free question's scoring as the stamps the TV shows at the vote: a seal per prize (their count is how many answers
// can win), then the penalty's red X seal.
export const FreeFields = ({ question, index, onChange }: { question: FreeQuestion; index: number; onChange: (question: FreeQuestion) => void }) => {
  const label = `Question ${index + 1}`;
  const { prizes } = question;
  const prizesIssues = useIssues(`questions.${index}.prizes`);
  const penaltyIssues = useIssues(`questions.${index}.penalty`);
  return (
    <>
      <p className="wk-free-hint">Players type their own answer</p>
      <div className="wk-prizes" role="group" aria-label={`${label} prizes`} {...prizesIssues.field}>
        {prizes.map((points, i) => {
          const stamp = voteStamp({ place: i, penalised: false });
          return (
            <label key={i} className="wk-prize">
              <span className="wk-seal" data-stamp={stamp?.kind}>
                <input type="number" step={1} min={0} max={1000} aria-label={`${label} prize ${i + 1}`} value={points} onChange={(e) => onChange({ ...question, prizes: prizes.with(i, Number(e.target.value)) })} />
              </span>
              {ordinal(i + 1)}
            </label>
          );
        })}
        <span className="wk-prize">
          <button type="button" className="wk-seal" aria-label={`Add a prize to ${label}`} disabled={prizes.length >= 16} onClick={() => onChange({ ...question, prizes: [...prizes, 0] })}>
            {Icon.plus}
          </button>
          Add
        </span>
        {prizes.length > 1 && (
          <span className="wk-prize">
            <button type="button" className="wk-seal" aria-label={`Remove the last prize from ${label}`} onClick={() => onChange({ ...question, prizes: prizes.slice(0, -1) })}>
              {Icon.minus}
            </button>
            Remove
          </span>
        )}
        <span className="wk-prizes-sep" />
        <label className="wk-prize">
          <span className="wk-seal" data-stamp="x">
            <input type="number" step={1} min={0} max={1000} aria-label={`${label} penalty`} {...penaltyIssues.field} value={question.penalty} onChange={(e) => onChange({ ...question, penalty: Number(e.target.value) })} />
          </span>
          Penalty
        </label>
      </div>
      {prizesIssues.messages}
      {penaltyIssues.messages}
    </>
  );
};
