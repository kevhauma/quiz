import type { View } from "../../../shared/protocol.ts";
import { HangingSign } from "./HangingSign.tsx";

export const QuestionSign = ({ view }: { view: View }) => (
  <HangingSign plaque={`Question ${view.index + 1} of ${view.total}`}>
    <h2 className={(view.question?.text.length ?? 0) > 70 ? "long" : ""}>{view.question?.text}</h2>
  </HangingSign>
);
