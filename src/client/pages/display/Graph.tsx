import { optStyle } from "../../ui.tsx";

// The bars reveal: one bar split by answer, each part in its option's colour and as wide as its share of the answers.
// Anonymous, and without points: no seals, nothing dimmed.
export const Graph = ({ counts }: { counts: number[] }) => {
  const total = counts.reduce((sum, n) => sum + n, 0);
  const pct = (n: number) => Math.round((n / total) * 100);
  const label = total ? counts.map((n, i) => `Option ${i + 1}: ${pct(n)}%`).join(", ") : "No answers";
  return (
    <div className="mq-graph" role="img" aria-label={label}>
      <span className="fill">
        {total === 0 ? (
          <span className="none">No answers</span>
        ) : (
          counts.map(
            (n, i) =>
              n > 0 && (
                <span key={i} className={`seg ${pct(n) < 9 ? "thin" : ""}`} style={{ ...optStyle(i), flexGrow: n }}>
                  <span className="chip">{i + 1}</span>
                  <span className="pc">{pct(n)}%</span>
                </span>
              ),
          )
        )}
      </span>
    </div>
  );
};
