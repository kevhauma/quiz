import type { Standing, View } from "../../../shared/protocol.ts";
import { Sign, Standings } from "../../ui.tsx";
import { StandingLine } from "./StandingLine.tsx";

// A checkpoint on the phone: the standings with your own row highlighted.
export const StandingsResult = ({ rows, standing, me }: { rows: Standing[]; standing: Standing | null | undefined; me: View["players"][number] }) => (
  <>
    <Sign>
      <h2>The standings</h2>
    </Sign>
    <StandingLine standing={standing} />
    <Standings rows={rows} highlight={me.id} />
  </>
);
