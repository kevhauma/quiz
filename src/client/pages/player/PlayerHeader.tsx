import type { View } from "../../../shared/protocol.ts";
import { Avatar } from "../../ui.tsx";

type Me = View["players"][number];

export const PlayerHeader = ({ me, score }: { me: Me; score: number }) => (
  <header className="me">
    <span className="pa">
      <Avatar file={me.avatar} />
    </span>
    <b>{me.nickname}</b>
    <span className="pts">{score}</span>
  </header>
);
