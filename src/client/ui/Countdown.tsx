import { useEffect, useMemo, useState } from "react";
import type { View } from "../../shared/protocol.ts";

// Whole seconds left until `endsIn` ms after it arrived (the server sends time left, not a timestamp: clocks differ).
const useSecondsLeft = (endsIn: number | null) => {
  const deadline = useMemo(() => (endsIn === null ? null : Date.now() + endsIn), [endsIn]);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (deadline === null) return;
    setNow(Date.now());
    const tick = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(tick);
  }, [deadline]);
  return deadline === null ? null : Math.max(0, Math.ceil((deadline - now) / 1000));
};

// The question's timer, or the 3 s countdown once everyone has answered. Styled per screen (.mq-clock).
export const Countdown = ({ view }: { view: View }) => {
  const left = useSecondsLeft(view.timer?.endsIn ?? null);
  const closing = useSecondsLeft(view.closingIn);
  if (closing !== null)
    return (
      <span className="mq-clock closing" role="timer">
        <b>{closing}</b>
        <span className="lbl">Everyone's in, closing…</span>
      </span>
    );
  if (left === null) return null;
  return (
    <span className={`mq-clock ${left === 0 ? "out" : left <= 5 ? "low" : ""}`} role="timer" aria-label={left === 0 ? "Time's up" : `${left} seconds left`}>
      <b>{left === 0 ? "Time's up" : left}</b>
    </span>
  );
};
