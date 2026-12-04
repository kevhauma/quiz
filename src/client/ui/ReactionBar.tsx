import { REACTIONS, type ClientMessage } from "../../shared/protocol.ts";

// Reactions: a bar players tap to send an emoji, and a layer of emojis that drift up and fade on every screen.
export const ReactionBar = ({ send }: { send: (m: ClientMessage) => void }) => (
  <div className="react-bar" aria-label="Send a reaction">
    {REACTIONS.map((emoji) => (
      <button key={emoji} type="button" aria-label={`React ${emoji}`} onClick={() => send({ type: "react", emoji })}>
        {emoji}
      </button>
    ))}
  </div>
);
