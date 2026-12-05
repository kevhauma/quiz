import type { View } from "../../../shared/protocol.ts";
import { Countdown } from "../../ui.tsx";
import { MiniOption } from "./MiniOption.tsx";

export const QuestionMini = ({ view, answered }: { view: View; answered: number }) => (
  <>
    <p className="meta">
      Question {view.index + 1} of {view.total}
      {view.phase === "question" && ` · ${answered} of ${view.players.length} answered`}
    </p>
    {view.phase === "question" && <Countdown view={view} />}
    {view.question?.image && <img className="thumb" src={view.question.image.small ?? view.question.image.src} alt={`Picture for question ${view.index + 1}`} />}
    {view.phase === "picture" && <p className="meta">The picture is full screen on the TV. Answers open next.</p>}
    <p className="q">{view.question?.text}</p>
    <ol>
      {view.question?.options.map((text, i) => (
        <MiniOption key={i} text={text} index={i} result={view.reveal?.options[i]} />
      ))}
    </ol>
  </>
);
