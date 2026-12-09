import type { ReactNode } from "react";
import { Bulbs } from "./Bulbs.tsx";

// The hanging sign at the top of a stage page: two chains, a gold frame of chasing bulbs, and an optional plaque.
export const HangingSign = ({ plaque, children }: { plaque?: ReactNode; children: ReactNode }) => (
  <header className="wk-hang">
    <i className="mq-chain cl" aria-hidden="true" />
    <i className="mq-chain cr" aria-hidden="true" />
    <div className="mq-frame wk-sign">
      <Bulbs />
      <div className="in">{children}</div>
    </div>
    {plaque}
  </header>
);
