import type { View } from "../../../shared/protocol.ts";
import { Answers } from "./Answers.tsx";
import { Cast } from "./Cast.tsx";
import { QuestionSign } from "./QuestionSign.tsx";

export const QuestionStage = ({ view }: { view: View }) => (
  <>
    <QuestionSign view={view} />
    {view.question?.free ? <p className="mq-free-hint">Type your answer on your phone</p> : <Answers view={view} />}
    <Cast view={view} />
  </>
);
