import type { ReactNode } from "react";
import { usePath } from "../lib.ts";
import { Link } from "./Link.tsx";
import { SideLights } from "./SideLights.tsx";

// Home and the quizmaster screens on the full stage: velvet, a valance with the nav, gold pilasters and tied-back
// drapes on wide screens, and a plank floor with footlights.
export const Stage = ({ nav = true, className = "", children }: { nav?: boolean; className?: string; children: ReactNode }) => {
  const path = usePath();
  const item = (to: string, label: string) => (
    <Link to={to} className="" aria-current={path === to ? "page" : undefined}>
      {label}
    </Link>
  );
  return (
    <div className={`bw wk ${className}`}>
      <div className="wk-set" aria-hidden="true">
        <i className="pil pl"><SideLights /></i> <i className="pil pr"><SideLights /></i> <i className="drape dl" /> <i className="drape dr" /> <i className="tie tl" /> <i className="tie tr" />
      </div>
      <header className="wk-val">
        {nav && (
          <nav aria-label="Main">
            <Link to="/" className="brand">Quiz</Link>
            {item("/quizzes", "My quizzes")}
            {item("/account", "Account")}
          </nav>
        )}
      </header>
      <main className="wk-col">{children}</main>
      <footer className="wk-floor">
        <Link to="/privacy" className="">Privacy</Link>
      </footer>
    </div>
  );
};
