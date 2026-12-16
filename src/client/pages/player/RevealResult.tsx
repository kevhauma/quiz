import type { Standing, View } from "../../../shared/protocol.ts";
import { optStyle, scoreKind, Sign, signed, Standings } from "../../ui.tsx";
import { StandingLine } from "./StandingLine.tsx";

type Me = View["players"][number];

// Your pick (or a free question's answer, which the reveal lists by author) and its points; then your total, rank
// and the board, unless the quiz hides the leaderboard.
export const RevealResult = ({ view, pick: choice, standing, me }: { view: View; pick: number | null; standing: Standing | null | undefined; me: Me }) => {
  const gain = view.you?.gain ?? 0;
  if (!view.reveal) return null;
  const authored = view.reveal.options.findIndex((o) => o.pickers?.includes(me.avatar));
  const pick = !view.question?.free ? choice : authored === -1 ? null : authored;
  return (
    <>
      {pick === null ? (
        <Sign>
          <h2>No answer this time: 0 points</h2>
        </Sign>
      ) : (
        <div className="tix mine" style={{ ...optStyle(pick), viewTransitionName: `tix-${view.index}-${pick}` }} data-score={scoreKind(gain)}>
          <span className="chip">{pick + 1}</span>
          <span className="txt">{view.question?.options[pick]}</span>
          <span className="stamp">{signed(gain)}</span>
        </div>
      )}
      <StandingLine standing={standing} />
      {view.standings && <Standings rows={view.standings} highlight={me.id} />}
    </>
  );
};
