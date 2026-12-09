import type { ReactNode } from "react";
import { Bulbs } from "./Bulbs.tsx";

export const Sign = ({ children }: { children: ReactNode }) => (
  <div className="sign mq-frame">
    <Bulbs />
    <div className="in">{children}</div>
  </div>
);
