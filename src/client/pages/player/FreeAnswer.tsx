import { useState } from "react";
import { MAX_ANSWER_LENGTH, type ClientMessage, type View } from "../../../shared/protocol.ts";
import { Countdown, Sign } from "../../ui.tsx";
import { PhonePicture } from "./PhonePicture.tsx";

// A free question: type an answer and send it; the last one sent before close counts, and a blank one is no answer.
export const FreeAnswer = ({ view, send }: { view: View; send: (m: ClientMessage) => void }) => {
  const sent = view.you?.answer ?? "";
  const [text, setText] = useState(sent);
  if (!view.question) return null;
  return (
    <>
      <Countdown view={view} />
      {view.question.image && <PhonePicture image={view.question.image} label={`Picture for question ${view.index + 1}`} />}
      <Sign>
        <h2>{view.question.text}</h2>
      </Sign>
      <form
        className="contents"
        onSubmit={(event) => {
          event.preventDefault();
          send({ type: "answer", text });
        }}
      >
        <label className="mq-label">
          Your answer
          <input className="mq-input" value={text} maxLength={MAX_ANSWER_LENGTH} autoComplete="off" onChange={(event) => setText(event.target.value)} />
        </label>
        <button className="mq-go" type="submit" disabled={text.trim() === sent}>
          {sent ? "Change answer" : "Send"}
        </button>
      </form>
      <p className="hint">
        {sent ? `Sent: ${sent}. ` : ""}Question {view.index + 1} of {view.total}. Change your answer until it closes.
      </p>
    </>
  );
};
