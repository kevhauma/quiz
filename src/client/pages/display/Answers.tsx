import type { CSSProperties } from "react";
import type { View } from "../../../shared/protocol.ts";
import { Avatar, optStyle, scoreKind, signed } from "../../ui.tsx";

export const Answers = ({ view }: { view: View }) => {
  const options = view.question?.options ?? [];
  const oneColumn = view.reveal && view.standings && options.length <= 6;
  const answered = view.reveal?.options.reduce((sum, o) => sum + o.count, 0) ?? 0;
  return (
    <ol className="mq-tix" style={{ "--rows": oneColumn ? options.length : Math.ceil(options.length / 2) } as CSSProperties}>
      {options.map((text, i) => {
        const result = view.reveal?.options[i];
        const pct = result && answered ? Math.round((result.count / answered) * 100) : 0;
        return (
          <li key={i} className="tix" style={optStyle(i)} data-score={result && scoreKind(result.points)}>
            <span className="chip">{i + 1}</span>
            <span className={`txt ${text.length > 40 ? "long" : ""}`}>{text}</span>
            {result && (
              <>
                {result.pickers ? (
                  <span className="picks" aria-label={`${result.count} picked this`}>
                    {result.pickers.map((file, n) => (
                      <Avatar key={n} file={file} />
                    ))}
                    <b>{result.count}</b>
                  </span>
                ) : (
                  <>
                    <span className="bar" style={{ "--pct": pct } as CSSProperties} aria-hidden="true" />
                    <span className="picks" aria-label={`${result.count} picked this, ${pct}%`}>
                      <b>
                        {result.count} · {pct}%
                      </b>
                    </span>
                  </>
                )}
                <span className="stamp">{signed(result.points)}</span>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
};
