import { useEffect, useMemo, useState } from "react";
import type { View } from "../../shared/protocol.ts";

const CLOSING_MS = 3000; // the fixed countdown after the last player answers (PLAN § Timer)

// Ms left until `endsIn` ms after it arrived (the server sends time left, not a timestamp: clocks differ).
const useMsLeft = (endsIn: number | null) => {
  const deadline = useMemo(() => (endsIn === null ? null : Date.now() + endsIn), [endsIn]);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (deadline === null) return;
    setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(tick);
  }, [deadline]);
  return deadline === null ? null : Math.max(0, deadline - now);
};

// A ring that fills over the closing countdown. Its start is fixed when it mounts, so later views (players can still
// change their pick) don't restart it.
const Loader = ({ ms }: { ms: number }) => {
  const [delay] = useState(() => ms - CLOSING_MS);
  return <i className="loader" style={{ animationDelay: `${delay}ms` }} />;
};

// The question's timer, or a loader once everyone has answered. Styled per screen (.mq-clock).
export const Countdown = ({ view }: { view: View }) => {
  const left = useMsLeft(view.timer?.endsIn ?? null);
  if (view.closingIn !== null)
    return (
      <span className="mq-clock closing" role="timer" aria-label="Everyone's in, closing">
        <b>
          <Loader ms={view.closingIn} />
        </b>
      </span>
    );
  if (left === null) return null;
  const seconds = Math.ceil(left / 1000);
  return (
    <span className={`mq-clock ${seconds === 0 ? "out" : seconds <= 5 ? "low" : ""}`} role="timer" aria-label={seconds === 0 ? "Time's up" : `${seconds} seconds left`}>
      <b>{seconds === 0 ? "Time's up" : seconds}</b>
    </span>
  );
};

// The TV's timer bar across the top of the screen, filling left to right as the time runs out.
export const TimerBar = ({ view }: { view: View }) => {
  const left = useMsLeft(view.timer?.endsIn ?? null);
  if (left === null || !view.timer) return null;
  return (
    <div className={`mq-timebar ${left <= 5000 ? "low" : ""}`} aria-hidden="true">
      <i style={{ transform: `scaleX(${1 - left / (view.timer.seconds * 1000)})` }} />
    </div>
  );
};
