import type { View } from "../../../shared/protocol.ts";
import { Standings } from "../../ui.tsx";
import { Answers } from "./Answers.tsx";
import { QuestionSign } from "./QuestionSign.tsx";

export const RevealStage = ({ view }: { view: View }) => {
  if (!view.reveal) return null;
  const count = view.question?.options.length ?? 0;
  if (view.question?.free && count === 0)
    return (
      <>
        <QuestionSign view={view} />
        <p className="mq-free-hint">No answers</p>
      </>
    );
  // The quiz hides the leaderboard at the reveal: the answers alone, full width.
  if (!view.standings)
    return (
      <>
        <QuestionSign view={view} />
        <Answers view={view} />
      </>
    );
  return (
    <>
      <QuestionSign view={view} />
      <div className={`mq-split ${count > 6 ? "many" : ""}`}>
        <Answers view={view} />
        <div className="mq-inner">
          <Standings rows={view.standings} title="The standings" />
          <i className="mq-curtain l" aria-hidden="true" />
          <i className="mq-curtain r" aria-hidden="true" />
        </div>
      </div>
    </>
  );
};
