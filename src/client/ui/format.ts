import type { CSSProperties } from "react";

// 8 colour roles cycle; text on a face uses that colour's ink token.
export const optStyle = (i: number) => ({ "--c": `var(--color-c${(i % 8) + 1})`, "--ci": `var(--color-i${(i % 8) + 1})` }) as CSSProperties;
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
export const pointsLabel = signed;
export const scoreKind = (n: number) => (n > 0 ? "pos" : n < 0 ? "neg" : "zero");
const ordinals = new Intl.PluralRules("en", { type: "ordinal" });
const suffixes: Partial<Record<Intl.LDMLPluralRule, string>> = { one: "st", two: "nd", few: "rd" };
// 1 → "1st", 2 → "2nd", 11 → "11th".
export const ordinal = (n: number) => `${n}${suffixes[ordinals.select(n)] ?? "th"}`;
// A free answer's stamp at the vote: its place (kind 1–3 for gold, silver, bronze; "n" for later places, grey) or X for a
// penalty.
export const voteStamp = ({ place, penalised }: { place: number | null; penalised: boolean }) => {
  if (penalised) return { text: "X", kind: "x" };
  if (place === null) return null;
  return { text: ordinal(place + 1), kind: place < 3 ? String(place + 1) : "n" };
};
