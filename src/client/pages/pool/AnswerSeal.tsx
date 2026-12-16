import type { PoolAnswer, PoolOption } from "../../../shared/protocol.ts";

const LABELS: Record<PoolAnswer | "wrong", string> = { right: "Right", partial: "Partly right", wrong: "Wrong" };
const SYMBOLS: Record<PoolAnswer | "wrong", string> = { right: "✓", partial: "½", wrong: "✗" };

export const answerLabel = (option: PoolOption) => LABELS[option.answer ?? "wrong"];

const NEXT: Record<PoolAnswer | "wrong", PoolAnswer | "wrong"> = { right: "partial", partial: "wrong", wrong: "right" };

// The pool's option seal: right, partly right or wrong, shown as ✓, ½ or ✗; a click moves to the next one.
export const answerSeal = (option: PoolOption, index: number, onChange: (option: PoolOption) => void) => {
  const current = option.answer ?? "wrong";
  const next = NEXT[current];
  const { answer: _, ...rest } = option;
  return (
    <button type="button" aria-label={`Option ${index + 1} is ${LABELS[current]}`} title={`${LABELS[current]} (click for ${LABELS[next].toLowerCase()})`} onClick={() => onChange(next === "wrong" ? rest : { ...rest, answer: next })}>
      {SYMBOLS[current]}
    </button>
  );
};

// Right lights the seal gold, partly right silver, wrong leaves it dark.
export const answerScore = (option: PoolOption) => (option.answer === "right" ? "pos" : option.answer === "partial" ? "part" : "zero");

export const blankPoolQuestion = () => ({ text: "", options: [{ text: "", answer: "right" as const }, { text: "" }] });
