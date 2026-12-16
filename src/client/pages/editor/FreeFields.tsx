import { Button, Icon, ordinal } from "../../ui.tsx";
import type { FreeQuestion } from "../../../shared/protocol.ts";

// A free question's scoring: the prizes (their count is how many answers can win), the penalty and the votes.
export const FreeFields = ({ question, index, onChange }: { question: FreeQuestion; index: number; onChange: (question: FreeQuestion) => void }) => {
  const label = `Question ${index + 1}`;
  const { prizes } = question;
  return (
    <>
      <div className="wk-fields" role="group" aria-label={`${label} prizes`}>
        <span className="wk-field">Prizes</span>
        {prizes.map((points, i) => (
          <label key={i} className="wk-secs">
            {ordinal(i + 1)}
            <input className="wk-in" type="number" step={1} min={0} max={1000} aria-label={`${label} prize ${i + 1}`} value={points} onChange={(e) => onChange({ ...question, prizes: prizes.with(i, Number(e.target.value)) })} />
          </label>
        ))}
        <Button icon aria-label={`Remove the last prize from ${label}`} disabled={prizes.length <= 1} onClick={() => onChange({ ...question, prizes: prizes.slice(0, -1) })}>
          {Icon.close}
        </Button>
        <Button icon aria-label={`Add a prize to ${label}`} disabled={prizes.length >= 16} onClick={() => onChange({ ...question, prizes: [...prizes, 0] })}>
          {Icon.plus}
        </Button>
      </div>
      <div className="wk-fields">
        <label className="wk-secs">
          Penalty
          <input className="wk-in" type="number" step={1} min={0} max={1000} aria-label={`${label} penalty`} value={question.penalty} onChange={(e) => onChange({ ...question, penalty: Number(e.target.value) })} />
        </label>
        <label className="wk-field">
          Votes
          <select className="wk-in" aria-label={`${label} votes`} value={String(question.votes)} onChange={(e) => onChange({ ...question, votes: e.target.value === "prizes" ? "prizes" : 1 })}>
            <option value="1">One per player</option>
            <option value="prizes">One per prize</option>
          </select>
        </label>
      </div>
    </>
  );
};
