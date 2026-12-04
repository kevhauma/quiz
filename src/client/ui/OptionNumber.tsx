import { optStyle } from "./format.ts";

// A colour disc with the option number, for lists outside the answer signs (editor, remote).
export const OptionNumber = ({ i }: { i: number }) => (
  <span className="dot" style={optStyle(i)}>
    {i + 1}
  </span>
);
