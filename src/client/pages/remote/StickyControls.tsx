import type { ClientMessage, View } from "../../../shared/protocol.ts";
import { endRoom, primaryAction, switchMode, takeAction } from "../../ui.tsx";

export const StickyControls = ({ view, send, primary }: { view: View; send: (m: ClientMessage) => void; primary: ReturnType<typeof primaryAction> }) => {
  if (!view.control) return <p className="note">Waiting for control…</p>;
  return (
    <>
      {primary && (
        <button className="mq-go" type="button" disabled={primary.disabled} onClick={() => takeAction(view, send)}>
          {primary.label}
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
