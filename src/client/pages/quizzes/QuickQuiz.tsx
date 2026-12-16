import { useRef, useState } from "react";
import { storage, type ApiError } from "../../lib.ts";
import { Button, Icon } from "../../ui.tsx";
import { DEFAULT_SETTINGS, type Mode, type Settings } from "../../../shared/protocol.ts";
import { DEFAULT_DIFFICULTY_POINTS, TRIVIA_CATEGORIES, TRIVIA_DIFFICULTIES, type DifficultyPoints, type TriviaDifficulty } from "../../../shared/trivia.ts";
import { QuizSettings } from "../editor/QuizSettings.tsx";
import { PointsSlider } from "./PointsSlider.tsx";
import { modes } from "./QuizRow.tsx";

type Choices = { category: number | null; difficulty: TriviaDifficulty | null; amount: number; points: DifficultyPoints; settings: Settings };
export type QuickStart = Choices & { mode: Mode };

const STORAGE_KEY = "quickQuiz";
const solo = { mode: "solo", icon: Icon.phone, label: "Solo", text: "Play alone on this device. Only the timer setting applies." } as const;
const DEFAULTS: Choices = { category: null, difficulty: null, amount: 10, points: DEFAULT_DIFFICULTY_POINTS, settings: DEFAULT_SETTINGS };

// This browser's last-used choices; anything odd in them is caught by the server.
export const remembered = (): Choices => {
  try {
    const saved = JSON.parse(storage.get(STORAGE_KEY) ?? "{}");
    return { ...DEFAULTS, ...saved, settings: { ...DEFAULT_SETTINGS, ...saved.settings } };
  } catch {
    return DEFAULTS;
  }
};

export const Attribution = () => (
  <p className="wk-meta">
    Questions from <a href="https://opentdb.com" target="_blank" rel="noreferrer">Open Trivia DB</a>,{" "}
    <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>
  </p>
);

// "Quick quiz": a live game from trivia questions fetched on the spot. Picking a control mode starts it.
export const QuickQuiz = ({ onStart }: { onStart: (start: QuickStart) => Promise<void> }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const [choices, setChoices] = useState(remembered);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const start = async (mode: Mode) => {
    setError(null);
    setStarting(true);
    const serialized = JSON.stringify(choices);
    storage.set(STORAGE_KEY, serialized);
    try {
      await onStart({ ...choices, mode });
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setStarting(false);
    }
  };

  return (
    <>
      <Button onClick={() => dialog.current?.showModal()}>Quick quiz</Button>
      {/* A click on the backdrop lands on the dialog itself and closes it. */}
      <dialog ref={dialog} className="wk-panel wk-pick" aria-label="Quick quiz" onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}>
        <div className="wk-pick-hd">
          <h2>Quick quiz</h2>
          <Button icon aria-label="Close" onClick={() => dialog.current?.close()}>{Icon.close}</Button>
        </div>
        <div className="wk-fields">
          <label className="wk-field">
            Category
            <select className="wk-in" value={choices.category ?? ""} onChange={(e) => setChoices({ ...choices, category: e.target.value ? Number(e.target.value) : null })}>
              <option value="">Any</option>
              {TRIVIA_CATEGORIES.map(({ id, name }) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>
          </label>
          <label className="wk-field">
            Difficulty
            <select
              className="wk-in"
              value={choices.difficulty ?? ""}
              onChange={(e) => setChoices({ ...choices, difficulty: (e.target.value || null) as TriviaDifficulty | null })}
            >
              <option value="">Any</option>
              {TRIVIA_DIFFICULTIES.map((difficulty) => (
                <option key={difficulty} value={difficulty}>{difficulty}</option>
              ))}
            </select>
          </label>
          <label className="wk-field wk-secs">
            Questions
            <input className="wk-in" type="number" step={1} min={1} max={50} value={choices.amount} onChange={(e) => setChoices({ ...choices, amount: Number(e.target.value) })} />
          </label>
        </div>
        {/* Any mixes difficulties; a single difficulty scores every correct answer 1000. */}
        {choices.difficulty === null && <PointsSlider points={choices.points} onChange={(points) => setChoices({ ...choices, points })} />}
        <QuizSettings settings={choices.settings} onChange={(settings) => setChoices({ ...choices, settings })} />
        {error && <p className="wk-err" role="alert">{error}</p>}
        {[...modes, solo].map(({ mode, icon, label, text }) => (
          <button key={mode} type="button" className="wk-pick-opt" disabled={starting} onClick={() => start(mode)}>
            {icon}
            <span><b>{label}</b>{starting ? "Fetching questions…" : text}</span>
          </button>
        ))}
        <Attribution />
      </dialog>
    </>
  );
};
