import { unlockSound } from "../../sound.ts";

const speaker = <path d="M3 9v6h4l5 4V5L7 9H3z" fill="currentColor" />;
const SpeakerOn = <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">{speaker}<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
const SpeakerOff = <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">{speaker}<path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;

export const SoundButton = ({ muted, onToggle }: { muted: boolean; onToggle: () => void }) => (
  <button
    className="mq-sound"
    type="button"
    aria-pressed={!muted}
    aria-label={muted ? "Turn sound on" : "Turn sound off"}
    onClick={() => {
      unlockSound();
      onToggle();
    }}
  >
    {muted ? SpeakerOff : SpeakerOn}
  </button>
);
