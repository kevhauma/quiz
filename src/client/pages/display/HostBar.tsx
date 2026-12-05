import type { ClientMessage, View } from "../../../shared/protocol.ts";
import { canTogglePicture, Countdown, endRoom, primaryAction, switchMode, takeAction, togglePicture } from "../../ui.tsx";

export const HostBar = ({ view, send, error }: { view: View; send: (m: ClientMessage) => void; error: string | null }) => {
  const primary = primaryAction(view);
  return (
    <div className="mq-bar">
      <span className="ttl">{view.title}</span>
      {error ? (
        <span className="err" role="alert">{error}</span>
      ) : (
        view.phase === "question" && (
          <span>
            {view.players.filter((p) => p.answered).length} of {view.players.length} have answered
          </span>
        )
      )}
      {view.phase === "question" && <Countdown view={view} />}
      <span className="sp" />
      {canTogglePicture(view) && (
        <button className="mq-btn" type="button" aria-pressed={view.fullPicture} onClick={() => togglePicture(send)}>
          Fullscreen picture
        </button>
      )}
      <button className="mq-btn" type="button" onClick={() => switchMode(view, send)}>
        Phone control
      </button>
      <button className="mq-btn" type="button" onClick={() => endRoom(send)}>
        End room
      </button>
      {primary && (
        <button className="mq-btn go" type="button" disabled={primary.disabled} onClick={() => takeAction(view, send)}>
          {primary.label} <kbd>Space</kbd>
        </button>
      )}
    </div>
  );
};
