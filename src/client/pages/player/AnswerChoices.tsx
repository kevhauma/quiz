import type { ClientMessage, View } from "../../../shared/protocol.ts";
import { Countdown, Sign } from "../../ui.tsx";
import { AnswerButton } from "./AnswerButton.tsx";
import { PhonePicture } from "./PhonePicture.tsx";

export const AnswerChoices = ({ view, pick, send }: { view: View; pick: number | null; send: (m: ClientMessage) => void }) => {
  if (!view.question) return null;
  return (
    <>
      <Countdown view={view} />
      {view.question.image && <PhonePicture image={view.question.image} label={`Picture for question ${view.index + 1}`} />}
      <Sign>
        <h2>{view.question.text}</h2>
      </Sign>
      <ol className="opts">
        {view.question.options.map((text, i) => (
          <li key={i} style={{ viewTransitionName: `tix-${view.index}-${i}` }}>
            <AnswerButton text={text} index={i} picked={pick === i} onPick={() => send({ type: "pick", option: i })} />
          </li>
        ))}
      </ol>
      <p className="hint">
        Question {view.index + 1} of {view.total}.{view.mode !== "solo" && " Change your pick until it closes."}
      </p>
    </>
  );
};
