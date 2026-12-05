import { MAX_REACTION_LENGTH, MAX_REACTIONS } from "../../../shared/protocol.ts";
import type { Settings } from "./types.ts";

// Quiz-wide settings, above the questions.
export const QuizSettings = ({ settings, onChange }: { settings: Settings; onChange: (settings: Settings) => void }) => {
  const check = (key: "closeOnTimeout" | "closeOnAllAnswered" | "hideStandings", label: string) => (
    <label className="wk-check">
      <input type="checkbox" checked={settings[key]} onChange={(e) => onChange({ ...settings, [key]: e.target.checked })} />
      {label}
    </label>
  );
  // MAX_REACTIONS slots; the server drops empty ones on save.
  const slots = Array.from({ length: MAX_REACTIONS }, (_, i) => settings.reactions[i] ?? "");
  return (
    <section className="wk-panel wk-settings" aria-label="Quiz settings">
      <div className="wk-fields">
        <label className="wk-check">
          <input type="checkbox" checked={settings.timer !== null} onChange={(e) => onChange({ ...settings, timer: e.target.checked ? 30 : null })} />
          Timer
        </label>
        {settings.timer !== null && <Seconds value={settings.timer} label="Timer length" onChange={(timer) => onChange({ ...settings, timer })} />}
      </div>
      <div className="wk-fields">
        {check("closeOnTimeout", "Close when time runs out")}
        {check("closeOnAllAnswered", "Close when everyone has answered")}
      </div>
      <div className="wk-fields">{check("hideStandings", "Hide leaderboard at reveal")}</div>
      <div className="wk-fields" role="group" aria-labelledby="wk-reactions">
        <span id="wk-reactions" className="wk-field">Reactions</span>
        {slots.map((emoji, i) => (
          <input
            key={i}
            className="wk-in wk-emoji"
            aria-label={`Reaction ${i + 1}`}
            maxLength={MAX_REACTION_LENGTH}
            value={emoji}
            onChange={(e) => onChange({ ...settings, reactions: slots.with(i, e.target.value) })}
          />
        ))}
      </div>
    </section>
  );
};

export const Seconds = ({ value, label, onChange }: { value: number; label: string; onChange: (value: number) => void }) => (
  <span className="wk-secs">
    <input className="wk-in" type="number" step={1} min={10} max={600} aria-label={`${label} in seconds`} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    seconds
  </span>
);
