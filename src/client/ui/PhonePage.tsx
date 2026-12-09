import type { ReactNode } from "react";

// A phone-width game screen on velvet, under a valance (player, remote, gone, loading).
// shut: the house curtain is closed over the screen (between scenes, see useCurtain).
export const PhonePage = ({ children, className = "", shut = false }: { children: ReactNode; className?: string; shut?: boolean }) => (
  <main className="ph-page bw">
    <div className={`ph ${shut ? "is-shut" : ""}`}>
      <i className="ph-val" aria-hidden="true" />
      <div className={`mq-p ${className}`}>{children}</div>
      <i className="mq-curtain l" aria-hidden="true" />
      <i className="mq-curtain r" aria-hidden="true" />
    </div>
  </main>
);
