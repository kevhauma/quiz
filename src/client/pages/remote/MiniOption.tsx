import { OptionNumber, pointsLabel } from "../../ui.tsx";

// One answer in the mini view: its number and text, plus the pick count and points once revealed.
export const MiniOption = ({ text, index, result }: { text: string; index: number; result?: { pickers: string[]; points: number } }) => (
  <li className={result?.points === 0 ? "dim" : ""}>
    <OptionNumber i={index} />
    <span className="flex-1">{text}</span>
    {result && (
      <span className="meta">
        {result.pickers.length} · {pointsLabel(result.points)}
      </span>
    )}
  </li>
);
