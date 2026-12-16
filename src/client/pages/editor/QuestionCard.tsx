import { Button, Icon } from "../../ui.tsx";
import { FreeFields } from "./FreeFields.tsx";
import { PictureField } from "./PictureField.tsx";
import { pointsScore, pointsSeal } from "./PointsSeal.tsx";
import { QuestionFields } from "./QuestionFields.tsx";
import { Seconds } from "./QuizSettings.tsx";
import { blankQuestion } from "./helpers.ts";
import { DEFAULT_FREE, type Question } from "../../../shared/protocol.ts";

// Switching type keeps the text, picture, timer and checkpoint; options or prizes start over.
const switchType = (question: Question, type: string): Question => {
  const { text, image, timer, standingsAfter } = question;
  const kept = { text, image, timer, standingsAfter };
  return type === "free" ? { ...kept, type: "free", ...DEFAULT_FREE, prizes: [...DEFAULT_FREE.prizes] } : { ...blankQuestion(), ...kept };
};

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
      {question.type === "free" ? (
        <>
          <textarea className="wk-qtext" aria-label={`Question ${index + 1}`} rows={2} maxLength={300} placeholder="Question" value={question.text} onChange={(e) => onChange({ ...question, text: e.target.value })} />
          <PictureField image={question.image} index={index} onChange={(image) => onChange({ ...question, image })} />
          <FreeFields question={question} index={index} onChange={onChange} />
        </>
      ) : (
        <QuestionFields question={question} index={index} newOption={{ text: "", points: 0 }} seal={pointsSeal} score={pointsScore} onChange={onChange} />
      )}
      <div className="wk-fields">
        <label className="wk-field">
          Answers
          <select className="wk-in" aria-label={`Question ${index + 1} answers`} value={question.type ?? "choice"} onChange={(e) => onChange(switchType(question, e.target.value))}>
            <option value="choice">Choices</option>
            <option value="free">Free answer</option>
          </select>
        </label>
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
        {question.type !== "free" && (
          <>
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
          </>
        )}
      </div>
    </li>
  );
};
