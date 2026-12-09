import type { ReactNode } from "react";
import { Bulbs } from "../../ui.tsx";

export const HangingSign = ({ children, plaque }: { children: ReactNode; plaque?: ReactNode }) => (
  <div className="mq-hang">
    <i className="mq-chain cl" aria-hidden="true" />
    <i className="mq-chain cr" aria-hidden="true" />
    <div className="mq-sign mq-frame">
      <Bulbs />
      <div className="in">{children}</div>
      {plaque && <span className="mq-plaque">{plaque}</span>}
    </div>
  </div>
);
