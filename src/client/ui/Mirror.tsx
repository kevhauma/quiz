import { Avatar } from "./Avatar.tsx";

// A round mirror ringed with bulbs; lit when the player has answered (or is you).
export const Mirror = ({ file, lit, className = "" }: { file?: string; lit?: boolean; className?: string }) => (
  <span className={`mirror ${lit ? "lit" : ""} ${className}`}>{file && <Avatar file={file} />}</span>
);
