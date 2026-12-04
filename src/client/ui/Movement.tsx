import type { Standing } from "../../shared/protocol.ts";
import { Icon } from "./icons.tsx";

export const Movement = ({ s }: { s: Standing }) => {
  const d = s.prevRank - s.rank;
  if (d > 0) return <span className="mv up" aria-label={`up ${d}`}>{Icon.up}{d}</span>;
  if (d < 0) return <span className="mv down" aria-label={`down ${-d}`}>{Icon.down}{-d}</span>;
  return <span className="mv same" aria-label="no change">{Icon.same}</span>;
};
