import { Button, Icon } from "../../ui.tsx";
import { pointsScore, pointsSeal } from "./PointsSeal.tsx";
import { QuestionFields } from "./QuestionFields.tsx";
import { Seconds } from "./QuizSettings.tsx";
import type { Question } from "../../../shared/protocol.ts";

// One question's panel: its content (QuestionFields) and the question-level play settings.
export const QuestionCard = ({ question, index, total, defaultTimer, onChange, onMoveUp, onMoveDown, onDuplicate, onDelete }: {
  question: Question;
  index: number;
  total: number;
  defaultTimer: number | null;
  onChange: (question: Question) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) => {
  return (
    <li className="wk-q">
      <div className="wk-q-hd">
        <h2 className="wk-plq">Question {index + 1}</h2>
        <Button icon aria-label="Move up" disabled={index === 0} onClick={onMoveUp}>{Icon.moveUp}</Button>
        <Button icon aria-label="Move down" disabled={index === total - 1} onClick={onMoveDown}>{Icon.moveDown}</Button>
        <Button icon aria-label="Duplicate" disabled={total >= 100} onClick={onDuplicate}>{Icon.copy}</Button>
        <Button icon aria-label="Delete" disabled={total <= 1} onClick={onDelete}>{Icon.trash}</Button>
      </div>
      <QuestionFields question={question} index={index} newOption={{ text: "", points: 0 }} seal={pointsSeal} score={pointsScore} onChange={onChange} />
      <div className="wk-fields">
        <label className="wk-field">
          Timer
          <select
            className="wk-in"
            aria-label={`Question ${index + 1} timer`}
            value={question.timer === undefined ? "default" : question.timer === null ? "none" : "custom"}
            onChange={(e) => onChange({ ...question, timer: e.target.value === "default" ? undefined : e.target.value === "none" ? null : (defaultTimer ?? 30) })}
          >
            <option value="default">Quiz default{defaultTimer === null ? " (none)" : ` (${defaultTimer} s)`}</option>
            <option value="custom">Own length</option>
            <option value="none">No timer</option>
          </select>
        </label>
        {typeof question.timer === "number" && <Seconds value={question.timer} label={`Question ${index + 1} timer`} onChange={(timer) => onChange({ ...question, timer })} />}
        <label className="wk-field">
          Reveal
          <select className="wk-in" aria-label={`Question ${index + 1} reveal`} value={question.reveal ?? "avatars"} onChange={(e) => onChange({ ...question, reveal: e.target.value === "bars" ? "bars" : undefined })}>
            <option value="avatars">Avatars</option>
            <option value="bars">Bars (anonymous)</option>
          </select>
        </label>
        <label className="wk-check">
          <input type="checkbox" checked={!!question.shuffle} onChange={(e) => onChange({ ...question, shuffle: e.target.checked || undefined })} />
          Shuffle options
        </label>
      </div>
    </li>
  );
};
