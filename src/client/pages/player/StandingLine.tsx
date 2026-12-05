import type { Standing } from "../../../shared/protocol.ts";
import { Movement } from "../../ui.tsx";

export const StandingLine = ({ standing }: { standing: Standing | null | undefined }) =>
  standing ? (
    <p className="line">
      <span>
        Total<strong>{standing.score}</strong>
      </span>
      <span>
        Rank<strong>{standing.rank}</strong>
      </span>
      <Movement s={standing} />
    </p>
  ) : null;
