import type { Standing, View } from "../../../shared/protocol.ts";
import { Sign, Standings } from "../../ui.tsx";

type Me = View["players"][number];

export const PodiumResult = ({ view, standing, me }: { view: View; standing: Standing | null | undefined; me: Me }) => {
  if (!view.podium) return null;
  return (
    <>
      <Sign>
        <h2>You finished #{standing?.rank}</h2>
      </Sign>
      <Standings rows={view.podium} highlight={me.id} final />
    </>
  );
};
