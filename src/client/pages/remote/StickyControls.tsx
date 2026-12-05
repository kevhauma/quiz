import type { ClientMessage, View } from "../../../shared/protocol.ts";
import { canTogglePicture, endRoom, primaryAction, switchMode, takeAction, togglePicture } from "../../ui.tsx";

export const StickyControls = ({ view, send, primary }: { view: View; send: (m: ClientMessage) => void; primary: ReturnType<typeof primaryAction> }) => {
  if (!view.control) return <p className="note">Waiting for control…</p>;
  return (
    <>
      {primary && (
        <button className="mq-go" type="button" disabled={primary.disabled} onClick={() => takeAction(view, send)}>
          {primary.label}
        </button>
      )}
      {canTogglePicture(view) && (
        <button className="mq-go ghost" type="button" aria-pressed={view.fullPicture} onClick={() => togglePicture(send)}>
          {view.fullPicture ? "Small picture on the TV" : "Fullscreen picture on the TV"}
        </button>
      )}
      <div className="grid grid-cols-2 gap-[3cqw]">
        <button className="mq-go ghost" type="button" onClick={() => switchMode(view, send)}>
          {view.mode === "pc" ? "Phone control" : "PC control"}
        </button>
        <button className="mq-go ghost" type="button" onClick={() => endRoom(send)}>
          End room
        </button>
      </div>
    </>
  );
};
