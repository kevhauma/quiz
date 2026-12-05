import { Button, Icon, optStyle, scoreKind } from "../../ui.tsx";
import type { Option } from "../../../shared/protocol.ts";

// One option: a drag grip, its coloured answer sign (text + points seal), and a remove button.
export const OptionRow = ({ option, index, canRemove, dragging, onDragStart, onDragEnd, onDragAllowed, onDrop, onChange, onRemove }: {
  option: Option;
  index: number;
  canRemove: boolean;
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onDragAllowed: boolean;
  onDrop: () => void;
  onChange: (option: Option) => void;
  onRemove: () => void;
}) => (
  <li className={`wk-opt ${dragging ? "dragging" : ""}`} onDragOver={(e) => onDragAllowed && e.preventDefault()} onDrop={onDrop}>
    <span draggable onDragStart={onDragStart} onDragEnd={onDragEnd} aria-label={`Reorder option ${index + 1}`} className="wk-grip">
      {Icon.grip}
    </span>
    <div className="tix" style={optStyle(index)} data-score={scoreKind(option.points)}>
      <span className="chip">{index + 1}</span>
      <input className="txt" maxLength={100} placeholder={`Option ${index + 1}`} value={option.text} onChange={(e) => onChange({ ...option, text: e.target.value })} />
      <span className="wk-seal">
        <input type="number" step={1} min={-1000} max={1000} aria-label={`Points for option ${index + 1}`} value={option.points} onChange={(e) => onChange({ ...option, points: Number(e.target.value) })} />
      </span>
    </div>
    <Button icon aria-label={`Remove option ${index + 1}`} disabled={!canRemove} onClick={onRemove}>
      {Icon.close}
    </Button>
  </li>
);
