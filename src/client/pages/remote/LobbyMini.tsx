import type { View } from "../../../shared/protocol.ts";
import { Mirror } from "../../ui.tsx";

export const LobbyMini = ({ players }: { players: View["players"] }) => (
  <>
    <p className="meta">{players.length} of 16 players in the lobby</p>
    <div className="flex flex-wrap gap-[2.4cqw]">
      {players.map((p) => (
        <span key={p.id} className="[--m:12cqw]" title={p.nickname}>
          <Mirror file={p.avatar} lit />
        </span>
      ))}
    </div>
    {players.length > 0 && <p className="m-0">{players.map((p) => p.nickname).join(", ")}</p>}
  </>
);
