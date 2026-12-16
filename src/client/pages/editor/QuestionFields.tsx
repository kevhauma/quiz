import { useState, type ReactNode } from "react";
import { Button, Icon } from "../../ui.tsx";
import type { Image } from "../../../shared/protocol.ts";
import { OptionRow } from "./OptionRow.tsx";
import { QuestionText } from "./QuestionText.tsx";
import { move } from "./helpers.ts";
import { useIssues } from "./issues.tsx";

type Content<O> = { text: string; options: O[]; image?: Image };

// A question's content: its text, picture, and draggable option rows. Drag state lives here because an option can
// only be reordered within its own question. Shared by the quiz editor (options with points) and the question pool
// (options marked right or partly right): `seal` renders an option's seal and `score` its seal colour.
export const QuestionFields = <O extends { text: string }, Q extends Content<O>>({ question, index, newOption, seal, score, onChange }: {
  question: Q;
  index: number;
  newOption: O;
  seal: (option: O, index: number, onChange: (option: O) => void) => ReactNode;
  score: (option: O) => string;
  onChange: (question: Q) => void;
}) => {
  const [dragging, setDragging] = useState<number | null>(null);
  const optionsIssues = useIssues(`questions.${index}.options`);
  const setOptions = (options: O[]) => onChange({ ...question, options });
  const setOption = (oi: number, next: O) => setOptions(question.options.map((o, i) => (i === oi ? next : o)));
  return (
    <>
      <QuestionText text={question.text} image={question.image} index={index} onText={(text) => onChange({ ...question, text })} onImage={(image) => onChange({ ...question, image })} />
      <ol className="wk-opts">
        {question.options.map((option, oi) => (
          <OptionRow
            key={oi}
            path={`questions.${index}.options.${oi}`}
            text={option.text}
            seal={seal(option, oi, (next) => setOption(oi, next))}
            score={score(option)}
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
            onText={(text) => setOption(oi, { ...option, text })}
            onRemove={() => setOptions(question.options.toSpliced(oi, 1))}
          />
        ))}
      </ol>
      {optionsIssues.messages}
      <Button className="wk-add" disabled={question.options.length >= 16} onClick={() => setOptions([...question.options, newOption])}>
        {Icon.plus} Add option
      </Button>
    </>
  );
};
