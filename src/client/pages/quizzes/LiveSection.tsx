import { Bulbs, Button, Link } from "../../ui.tsx";
import type { Links } from "./Quizzes.tsx";

// The running room is the one sign that's always lit: its bulbs chase.
export const LiveSection = ({ live, onEnd }: { live: Links; onEnd: () => void }) => (
  <section className="mq-frame wk-live" aria-label="Running room">
    <Bulbs />
    <div className="in">
      <p>
        Running room <b>{live.code}</b>
      </p>
      <div className="wk-actions">
        <Link to={live.displayUrl} className="wk-btn go">Open display</Link>
        <Link to={live.remoteUrl} className="wk-btn">Open remote</Link>
        <Button onClick={onEnd}>End room</Button>
      </div>
    </div>
  </section>
);
