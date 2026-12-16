import type { CSSProperties } from "react";
import type { View } from "../../../shared/protocol.ts";
import { Avatar, optStyle, scoreKind, signed } from "../../ui.tsx";
import { Graph } from "./Graph.tsx";

export const Answers = ({ view }: { view: View }) => {
  const options = view.question?.options ?? [];
  // Beside the standings or the picture, up to six answers stack in one column.
  const oneColumn = options.length <= 6 && (!!view.question?.image || (!!view.reveal && !!view.standings));
  // A bars reveal is anonymous (no pickers for any option): the signs stay plain and one bar below shows the split.
  const bars = view.reveal?.options[0]?.pickers === null;
  const list = (
    <ol className={`mq-tix ${oneColumn ? "one" : ""}`} style={{ "--rows": oneColumn ? options.length : Math.ceil(options.length / 2) } as CSSProperties}>
      {options.map((text, i) => {
        const result = bars ? undefined : view.reveal?.options[i];
        return (
          <li key={i} className="tix" style={{ ...optStyle(i), viewTransitionName: `tix-${view.index}-${i}` }} data-score={result && scoreKind(result.points)}>
            <span className="chip">{i + 1}</span>
            <span className={`txt ${text.length > 40 ? "long" : ""}`}>{text}</span>
            {result?.pickers && (
              <>
                <span className="picks" aria-label={view.question?.free ? `${result.count} votes` : `${result.count} picked this`}>
                  {result.pickers.map((file, n) => (
                    <Avatar key={n} file={file} />
                  ))}
                  <b>{result.count}</b>
                </span>
                <span className="stamp">{signed(result.points)}</span>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
  return bars && view.reveal ? (
    <div className="mq-answers">
      {list}
      <Graph counts={view.reveal.options.map((o) => o.count)} />
    </div>
  ) : (
    list
  );
};
