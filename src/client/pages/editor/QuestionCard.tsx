import { useState } from "react";
import { Button, Icon } from "../../ui.tsx";
import { OptionRow } from "./OptionRow.tsx";
import { PictureField } from "./PictureField.tsx";
import { Seconds } from "./QuizSettings.tsx";
import { move } from "./helpers.ts";
import type { Option, Question } from "../../../shared/protocol.ts";

// One question's panel: its text, its draggable option rows, and the question-level controls. Drag state lives here
// because an option can only be reordered within its own question.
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
  const [dragging, setDragging] = useState<number | null>(null);
  const setOptions = (options: Option[]) => onChange({ ...question, options });
  return (
    <li className="wk-q">
      <div className="wk-q-hd">
        <h2 className="wk-plq">Question {index + 1}</h2>
        <Button icon aria-label="Move up" disabled={index === 0} onClick={onMoveUp}>{Icon.moveUp}</Button>
        <Button icon aria-label="Move down" disabled={index === total - 1} onClick={onMoveDown}>{Icon.moveDown}</Button>
        <Button icon aria-label="Duplicate" disabled={total >= 100} onClick={onDuplicate}>{Icon.copy}</Button>
        <Button icon aria-label="Delete" disabled={total <= 1} onClick={onDelete}>{Icon.trash}</Button>
      </div>
      <textarea className="wk-qtext" aria-label={`Question ${index + 1}`} rows={2} maxLength={300} placeholder="Question" value={question.text} onChange={(e) => onChange({ ...question, text: e.target.value })} />
      <PictureField image={question.image} index={index} onChange={(image) => onChange({ ...question, image })} />
      <ol className="wk-opts">
        {question.options.map((option, oi) => (
          <OptionRow
            key={oi}
            option={option}
            index={oi}
            canRemove={question.options.length > 2}
            dragging={dragging === oi}
            onDragStart={() => setDragging(oi)}
            onDragEnd={() => setDragging(null)}
            onDragAllowed={dragging !== null}
            onDrop={() => {
              if (dragging !== null) setOptions(move(question.options, dragging, oi));
              setDragging(null);
            }}
            onChange={(next) => setOptions(question.options.map((o, i) => (i === oi ? next : o)))}
            onRemove={() => setOptions(question.options.toSpliced(oi, 1))}
          />
        ))}
      </ol>
      <Button className="wk-add" disabled={question.options.length >= 16} onClick={() => setOptions([...question.options, { text: "", points: 0 }])}>
        {Icon.plus} Add option
      </Button>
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
