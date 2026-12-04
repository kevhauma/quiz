import type { ReactNode } from "react";
import { Stage } from "./Stage.tsx";
import { HangingSign } from "./HangingSign.tsx";

// A quizmaster page. `sign` replaces the title in the sign (the editor puts the quiz title field there), and the
// page title then moves to the plaque under it.
export const Page = ({ title, sign, children }: { title: string; sign?: ReactNode; children: ReactNode }) => (
  <Stage>
    <HangingSign plaque={sign && <h1 className="mq-plaque">{title}</h1>}>{sign ?? <h1>{title}</h1>}</HangingSign>
    {children}
  </Stage>
);
