import { Qr } from "../../ui.tsx";

export const HostHandoff = ({ remoteUrl }: { remoteUrl: string }) => (
  <div className="mq-wait">
    <span className="mq-plaque">Waiting for the host</span>
    <div className="mq-qr small">
      <Qr text={remoteUrl} />
      <span>Quizmaster: scan to take over</span>
    </div>
  </div>
);
