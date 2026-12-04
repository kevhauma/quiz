import type { ReactNode } from "react";

export const Sign = ({ children }: { children: ReactNode }) => (
  <div className="sign mq-frame">
    <div className="in">{children}</div>
  </div>
);
