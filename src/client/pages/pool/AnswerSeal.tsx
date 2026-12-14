import type { PoolAnswer, PoolOption } from "../../../shared/protocol.ts";

const LABELS: Record<PoolAnswer | "wrong", string> = { right: "Right", partial: "Partly right", wrong: "Wrong" };
const SYMBOLS: Record<PoolAnswer | "wrong", string> = { right: "✓", partial: "½", wrong: "✗" };

export const answerLabel = (option: PoolOption) => LABELS[option.answer ?? "wrong"];

// The pool's option seal: right, partly right or wrong, shown as ✓, ½ or ✗.
export const answerSeal = (option: PoolOption, index: number, onChange: (option: PoolOption) => void) => (
  <select
    aria-label={`Option ${index + 1} is`}
    title={answerLabel(option)}
    value={option.answer ?? "wrong"}
    onChange={(e) => {
      const { answer: _, ...rest } = option;
      const value = e.target.value;
      onChange(value === "wrong" ? rest : { ...rest, answer: value as PoolAnswer });
    }}
  >
    {(["right", "partial", "wrong"] as const).map((answer) => (
      <option key={answer} value={answer} aria-label={LABELS[answer]}>
        {SYMBOLS[answer]}
      </option>
    ))}
  </select>
);

// Right lights the seal gold, partly right silver, wrong leaves it dark.
export const answerScore = (option: PoolOption) => (option.answer === "right" ? "pos" : option.answer === "partial" ? "part" : "zero");

export const blankPoolQuestion = () => ({ text: "", options: [{ text: "", answer: "right" as const }, { text: "" }] });
