import type { ReactNode } from "react";
import { Button, Icon, optStyle } from "../../ui.tsx";

// One option: a drag grip, its coloured answer sign (text + a seal: points in a quiz, right/partly/wrong in the pool),
// and a remove button. score colours the seal (data-score in work.css).
export const OptionRow = ({ text, seal, score, index, canRemove, dragging, onDragStart, onDragEnd, onDragAllowed, onDrop, onText, onRemove }: {
  text: string;
  seal: ReactNode;
  score: string;
  index: number;
  canRemove: boolean;
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDragAllowed: boolean;
  onDrop: () => void;
  onText: (text: string) => void;
  onRemove: () => void;
}) => (
  <li className={`wk-opt ${dragging ? "dragging" : ""}`} onDragOver={(e) => onDragAllowed && e.preventDefault()} onDrop={onDrop}>
    <span draggable onDragStart={onDragStart} onDragEnd={onDragEnd} aria-label={`Reorder option ${index + 1}`} className="wk-grip">
      {Icon.grip}
    </span>
    <div className="tix" style={optStyle(index)} data-score={score}>
      <span className="chip">{index + 1}</span>
      <input className="txt" maxLength={100} placeholder={`Option ${index + 1}`} value={text} onChange={(e) => onText(e.target.value)} />
      <span className="wk-seal">{seal}</span>
    </div>
    <Button icon aria-label={`Remove option ${index + 1}`} disabled={!canRemove} onClick={onRemove}>
      {Icon.close}
    </Button>
  </li>
);
