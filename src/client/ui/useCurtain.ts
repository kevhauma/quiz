import { useEffect, useRef, useState } from "react";

// The phone's house curtain: when `key` changes to a new scene, the curtains close over the old screen (CLOSE_MS,
// the CSS transition), the new screen swaps in behind them, and they open after HOLD_MS. A null key changes scene
// without the curtain. Returns the value to show (the old one while closing) and whether the curtains are shut.
const CLOSE_MS = 1000;
const HOLD_MS = 1500;
type Step = "open" | "closing" | "shut";
export const useCurtain = <T>(value: T, key: unknown) => {
  const [prev, setPrev] = useState(key);
  const [step, setStep] = useState<Step>("open");
  const held = useRef(value);
  // Set during render, so the new screen never paints before the curtain starts closing.
  if (key !== prev) {
    setPrev(key);
    if (key !== null) setStep("closing");
  }
  useEffect(() => {
    if (step === "open") return;
    const timer = setTimeout(() => setStep(step === "closing" ? "shut" : "open"), step === "closing" ? CLOSE_MS : HOLD_MS);
    return () => clearTimeout(timer);
  }, [step, prev]);
  if (key === prev && step !== "closing") held.current = value;
  return [held.current, step !== "open"] as const;
};
