import type { ReactNode } from "react";
import { Icon } from "../../ui.tsx";
import type { FreeQuestion, Question } from "../../../shared/protocol.ts";
import { useIssues } from "./issues.tsx";

// One chip per question setting, each showing its current value; a tap steps it to the next value.
const Chip = ({ icon, label, onClick, children }: { icon: ReactNode; label: string; onClick: () => void; children: ReactNode }) => (
  <button type="button" className="wk-chip" aria-label={label} onClick={onClick}>
    {icon}
    {children}
  </button>
);

// A question's play settings: the timer, then the reveal and shuffle (choices) or the votes (free answer).
export const QuestionChips = ({ question, index, defaultTimer, onChange }: { question: Question; index: number; defaultTimer: number | null; onChange: (question: Question) => void }) => {
  const label = `Question ${index + 1}`;
  const quizTimer = defaultTimer === null ? "off" : `${defaultTimer} s`;
  const timerText = question.timer === undefined ? `Quiz timer (${quizTimer})` : question.timer === null ? "No timer" : "Own timer";
  // Quiz default → own length → none → quiz default.
  const nextTimer = question.timer === undefined ? (defaultTimer ?? 30) : question.timer === null ? undefined : null;
  const timerIssues = useIssues(`questions.${index}.timer`);
  return (
    <>
      <div className="wk-chips">
        <span className="wk-chip-group">
          <Chip icon={Icon.clock} label={`${label} timer: ${timerText}`} onClick={() => onChange({ ...question, timer: nextTimer })}>
            {timerText}
          </Chip>
          {typeof question.timer === "number" && (
            <span className="wk-chip-secs">
              <input type="number" step={1} min={10} max={600} aria-label={`${label} timer in seconds`} {...timerIssues.field} value={question.timer} onChange={(e) => onChange({ ...question, timer: Number(e.target.value) })} />s
            </span>
          )}
        </span>
        {question.type === "free" ? (
          <Chip icon={Icon.check} label={`${label} votes: ${question.votes === 1 ? "one per player" : "one per prize"}`} onClick={() => {
              const votes: FreeQuestion["votes"] = question.votes === 1 ? "prizes" : 1;
              onChange({ ...question, votes });
            }}>
            {question.votes === 1 ? "1 vote each" : "1 vote per prize"}
          </Chip>
        ) : (
          <>
            <Chip icon={Icon.eye} label={`${label} reveal: ${question.reveal === "bars" ? "bars" : "avatars"}`} onClick={() => onChange({ ...question, reveal: question.reveal === "bars" ? undefined : "bars" })}>
              {question.reveal === "bars" ? "Anonymous bars at reveal" : "Avatars at reveal"}
            </Chip>
            <Chip icon={Icon.shuffle} label={`${label} options: ${question.shuffle ? "shuffled" : "in order"}`} onClick={() => onChange({ ...question, shuffle: question.shuffle ? undefined : true })}>
              {question.shuffle ? "Shuffled" : "In order"}
            </Chip>
          </>
        )}
      </div>
      {timerIssues.messages}
    </>
  );
};
