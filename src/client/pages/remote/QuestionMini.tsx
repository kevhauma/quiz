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
    <p className="q">{view.question?.text}</p>
    <ol>
      {view.question?.options.map((text, i) => (
        <MiniOption key={i} text={text} index={i} result={view.reveal?.options[i]} />
      ))}
    </ol>
  </>
);
