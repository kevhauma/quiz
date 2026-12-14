import { scoreKind } from "../../ui.tsx";
import type { Option } from "../../../shared/protocol.ts";

// The quiz editor's option seal: the points the option scores.
export const pointsSeal = (option: Option, index: number, onChange: (option: Option) => void) => (
  <input type="number" step={1} min={-1000} max={1000} aria-label={`Points for option ${index + 1}`} value={option.points} onChange={(e) => onChange({ ...option, points: Number(e.target.value) })} />
);

export const pointsScore = (option: Option) => scoreKind(option.points);
