import type { View } from "../../../shared/protocol.ts";
import { Mirror, Qr } from "../../ui.tsx";
import { HangingSign } from "./HangingSign.tsx";

const SEATS = 16;

export const Lobby = ({ view }: { view: View }) => (
  <>
    <HangingSign plaque={`Join at ${view.joinUrl.replace(/^https?:\/\//, "").replace(/\/join\/.*/, "")}`}>
      <p className="mq-code" aria-label={`Room code ${view.code.split("").join(" ")}`}>
        {view.code}
      </p>
    </HangingSign>
    <div className="mq-lobby">
      <div className="mq-qr">
        <Qr text={view.joinUrl} />
        <span>Scan to join</span>
      </div>
      <ul className="mq-seats" aria-label="Seats">
        {Array.from({ length: SEATS }, (_, i) => view.players[i]).map((p, i) =>
          p ? (
            <li key={p.id} style={{ viewTransitionName: `p-${p.id}` }} className={p.connected ? "" : "away"}>
              <Mirror file={p.avatar} lit />
              <span className="nm">{p.nickname}</span>
            </li>
          ) : (
            <li key={`empty-${i}`} className="empty" aria-hidden="true">
              <Mirror />
            </li>
          ),
        )}
        <li className="mq-count">
          {view.players.length} of {SEATS} seats taken
        </li>
      </ul>
      {view.remoteUrl ? (
        <div className="mq-qr small">
          <Qr text={view.remoteUrl} />
          <span>Quizmaster: scan to run the game from your phone</span>
        </div>
      ) : (
        <span />
      )}
    </div>
  </>
);
