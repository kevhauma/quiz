import type { Standing, View } from "../../../shared/protocol.ts";
import { Movement, optStyle, scoreKind, Sign, signed, Standings } from "../../ui.tsx";

type Me = View["players"][number];

export const RevealResult = ({ view, pick, standing, me }: { view: View; pick: number | null; standing: Standing | null | undefined; me: Me }) => {
  if (!view.reveal) return null;
  return (
    <>
      {pick === null ? (
        <Sign>
          <h2>No answer this time: 0 points</h2>
        </Sign>
      ) : (
        <div className="tix mine" style={optStyle(pick)} data-score={scoreKind(standing?.gain ?? 0)}>
          <span className="chip">{pick + 1}</span>
          <span className="txt">{view.question?.options[pick]}</span>
          <span className="stamp">{signed(standing?.gain ?? 0)}</span>
        </div>
      )}
      {standing && (
        <p className="line">
          <span>
            Total<strong>{standing.score}</strong>
          </span>
          <span>
            Rank<strong>{standing.rank}</strong>
          </span>
          <Movement s={standing} />
        </p>
      )}
      <Standings rows={view.reveal.standings} highlight={me.id} />
    </>
  );
};
