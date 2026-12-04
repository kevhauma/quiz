import type { CSSProperties } from "react";

// 8 colour roles cycle; text on a face uses that colour's ink token.
export const optStyle = (i: number) => ({ "--c": `var(--color-c${(i % 8) + 1})`, "--ci": `var(--color-i${(i % 8) + 1})` }) as CSSProperties;
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
export const pointsLabel = signed;
export const scoreKind = (n: number) => (n > 0 ? "pos" : n < 0 ? "neg" : "zero");
