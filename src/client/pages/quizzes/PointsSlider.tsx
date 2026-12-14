import { MAX_POINTS, POINTS_STEP, TRIVIA_DIFFICULTIES, type DifficultyPoints } from "../../../shared/trivia.ts";

// One track, a handle per difficulty: three stacked range inputs (only their thumbs take the pointer, see .wk-range).
// Handles stay a step apart, so they never cross and never fully cover each other (a covered thumb couldn't be grabbed).
export const PointsSlider = ({ points, onChange }: { points: DifficultyPoints; onChange: (points: DifficultyPoints) => void }) => {
  const move = (index: number, value: number) => {
    const lower = TRIVIA_DIFFICULTIES[index - 1];
    const upper = TRIVIA_DIFFICULTIES[index + 1];
    const floor = lower ? points[lower] + POINTS_STEP : POINTS_STEP;
    const ceiling = upper ? points[upper] - POINTS_STEP : MAX_POINTS;
    const clamped = Math.min(ceiling, value);
    const level = TRIVIA_DIFFICULTIES[index]!;
    onChange({ ...points, [level]: Math.max(floor, clamped) });
  };
  return (
    <fieldset className="wk-range">
      <legend className="wk-field">Points for a correct answer</legend>
      <div className="wk-range-track">
        {TRIVIA_DIFFICULTIES.map((level, index) => (
          <input
            key={level}
            type="range"
            min={POINTS_STEP}
            max={MAX_POINTS}
            step={POINTS_STEP}
            value={points[level]}
            aria-label={`${level} points`}
            onChange={(e) => move(index, e.target.valueAsNumber)}
          />
        ))}
      </div>
      <p className="wk-meta">
        {TRIVIA_DIFFICULTIES.map((level) => `${level} ${points[level]}`).join(" · ")}
      </p>
    </fieldset>
  );
};
