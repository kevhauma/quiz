import type { ReactNode } from "react";
import { PhonePage } from "./PhonePage.tsx";

export const Centered = ({ children }: { children: ReactNode }) => (
  <PhonePage>
    <p className="note mt-[30cqw]">{children}</p>
  </PhonePage>
);
