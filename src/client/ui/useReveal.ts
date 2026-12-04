import { useLayoutEffect, useState } from "react";

// Reveal choreography (DESIGN.md): answers at 250 ms, scoreboard at 1300 ms, re-sort and count-up at 2400 ms.
// Returns the classes for the screen root; replays whenever `key` changes (a layout effect, so the end state never paints first).
const REVEAL_STEPS = ["", "is-revealed", "is-revealed is-board", "is-revealed is-board is-settled"];
export const useReveal = (key: unknown) => {
  const [step, setStep] = useState(3);
  useLayoutEffect(() => {
    if (key === null || matchMedia("(prefers-reduced-motion: reduce)").matches) return setStep(3);
    setStep(0);
    const timers = [250, 1300, 2400].map((t, i) => setTimeout(() => setStep(i + 1), t));
    return () => timers.forEach(clearTimeout);
  }, [key]);
  return key === null ? "" : REVEAL_STEPS[step];
};
