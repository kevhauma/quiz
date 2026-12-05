import type { CSSProperties } from "react";
import type { View } from "../../../shared/protocol.ts";
import { Avatar, optStyle, scoreKind, signed } from "../../ui.tsx";

export const Answers = ({ view }: { view: View }) => {
  const options = view.question?.options ?? [];
  const oneColumn = view.reveal && view.standings && options.length <= 6;
  return (
    <ol className="mq-tix" style={{ "--rows": oneColumn ? options.length : Math.ceil(options.length / 2) } as CSSProperties}>
      {options.map((text, i) => {
        const result = view.reveal?.options[i];
        return (
          <li key={i} className="tix" style={optStyle(i)} data-score={result && scoreKind(result.points)}>
            <span className="chip">{i + 1}</span>
            <span className={`txt ${text.length > 40 ? "long" : ""}`}>{text}</span>
            {result && (
              <>
                <span className="picks" aria-label={`${result.pickers.length} picked this`}>
                  {result.pickers.map((file, n) => (
                    <Avatar key={n} file={file} />
                  ))}
                  <b>{result.pickers.length}</b>
                </span>
                <span className="stamp">{signed(result.points)}</span>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
};
