import type { ReactNode } from "react";

// A phone-width game screen on velvet, under a valance (player, remote, gone, loading).
export const PhonePage = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <main className="ph-page bw">
    <div className="ph">
      <i className="ph-val" aria-hidden="true" />
      <div className={`mq-p ${className}`}>{children}</div>
    </div>
  </main>
);
