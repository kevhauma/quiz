import type { View } from "../../../shared/protocol.ts";
import { Standings } from "../../ui.tsx";
import { HangingSign } from "./HangingSign.tsx";

// A checkpoint: the standings full screen between two questions.
export const StandingsStage = ({ view }: { view: View }) => (
  <>
    <HangingSign plaque={`After question ${view.index + 1} of ${view.total}`}>
      <h2>The standings</h2>
    </HangingSign>
    <div className="mq-checkpoint">
      <Standings rows={view.standings ?? []} title="Scores so far" />
    </div>
  </>
);
