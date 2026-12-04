import { useCallback, useState } from "react";

let nextFloatId = 0;
export const useReactionFloats = () => {
  const [floats, setFloats] = useState<{ id: number; emoji: string; x: number }[]>([]);
  const push = useCallback((emoji: string) => {
    const id = nextFloatId++;
    const x = 4 + Math.floor(Math.random() * 92);
    setFloats((current) => [...current, { id, emoji, x }]);
    setTimeout(() => setFloats((current) => current.filter((f) => f.id !== id)), 2600);
  }, []);
  return [floats, push] as const;
};
