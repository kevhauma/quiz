import { Button, Icon } from "../../ui.tsx";
import { FreeFields } from "./FreeFields.tsx";
import { pointsScore, pointsSeal } from "./PointsSeal.tsx";
import { QuestionFields } from "./QuestionFields.tsx";
import { QuestionChips } from "./QuestionChips.tsx";
import { QuestionText } from "./QuestionText.tsx";
import { blankQuestion } from "./helpers.ts";
import { useIssues } from "./issues.tsx";
import { DEFAULT_FREE, type Question } from "../../../shared/protocol.ts";

// Switching type keeps the text, picture, timer and checkpoint; options or prizes start over.
const switchType = (question: Question, type: string): Question => {
  const { text, image, timer, standingsAfter } = question;
  const kept = { text, image, timer, standingsAfter };
  return type === "free" ? { ...kept, type: "free", ...DEFAULT_FREE, prizes: [...DEFAULT_FREE.prizes] } : { ...blankQuestion(), ...kept };
};

const types = [["choice", "Choices"], ["free", "Free answer"]] as const;

// One question's panel: its type, its content (QuestionFields or FreeFields) and its play settings as chips.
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
  const issues = useIssues(`questions.${index}`);
  return (
    <li className="wk-q">
      <div className="wk-q-hd">
        <h2 className="wk-plq">Question {index + 1}</h2>
        <span className="wk-type" role="group" aria-label={`Question ${index + 1} answers`}>
          {types.map(([type, text]) => (
            <button key={type} type="button" aria-pressed={(question.type ?? "choice") === type} onClick={() => type !== (question.type ?? "choice") && onChange(switchType(question, type))}>
              {text}
            </button>
          ))}
        </span>
        <Button icon aria-label="Move up" disabled={index === 0} onClick={onMoveUp}>{Icon.moveUp}</Button>
        <Button icon aria-label="Move down" disabled={index === total - 1} onClick={onMoveDown}>{Icon.moveDown}</Button>
        <Button icon aria-label="Duplicate" disabled={total >= 100} onClick={onDuplicate}>{Icon.copy}</Button>
        <Button icon aria-label="Delete" disabled={total <= 1} onClick={onDelete}>{Icon.trash}</Button>
      </div>
      {issues.messages}
      {question.type === "free" ? (
        <>
          <QuestionText text={question.text} image={question.image} index={index} onText={(text) => onChange({ ...question, text })} onImage={(image) => onChange({ ...question, image })} />
          <FreeFields question={question} index={index} onChange={onChange} />
        </>
      ) : (
        <QuestionFields question={question} index={index} newOption={{ text: "", points: 0 }} seal={pointsSeal} score={pointsScore} onChange={onChange} />
      )}
      <QuestionChips question={question} index={index} defaultTimer={defaultTimer} onChange={onChange} />
    </li>
  );
};
