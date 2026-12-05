import type { View } from "../../../shared/protocol.ts";
import { Mirror } from "../../ui.tsx";

export const Cast = ({ view }: { view: View }) => (
  <ul className={`mq-cast ${view.players.length > 10 ? "crowd" : ""}`}>
    {view.players.map((p) => (
      <li key={p.id} style={{ viewTransitionName: `p-${p.id}` }} className={`${p.answered ? "lit" : ""} ${p.connected ? "" : "away"}`}>
        <Mirror file={p.avatar} />
        <span className="nm">{p.nickname}</span>
        <span className="sr-only">{p.answered ? "has answered" : "has not answered"}</span>
        {!p.connected && <span className="away-tag">reconnecting</span>}
      </li>
    ))}
  </ul>
);
