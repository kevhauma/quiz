import { Icon, optStyle } from "../../ui.tsx";

export const AnswerButton = ({ text, index, picked, onPick }: { text: string; index: number; picked: boolean; onPick: () => void }) => (
  <button type="button" className="tix" style={optStyle(index)} aria-pressed={picked} onClick={onPick}>
    <span className="chip">{index + 1}</span>
    <span className="txt">{text}</span>
    <span className="tick">{Icon.check}</span>
  </button>
);
