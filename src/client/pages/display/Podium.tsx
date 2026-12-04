import type { View } from "../../../shared/protocol.ts";
import { Mirror, Standings } from "../../ui.tsx";
import { HangingSign } from "./HangingSign.tsx";

export const Podium = ({ view }: { view: View }) => {
  const rows = view.podium ?? [];
  const rest = rows.slice(3);
  // Second, first, third, as on a podium.
  const steps = [1, 0, 2].flatMap((i) => {
    const s = rows[i];
    return s ? [{ s, place: i + 1 }] : [];
  });
  return (
    <>
      <HangingSign plaque="Final scores">
        <h2>{view.title}</h2>
      </HangingSign>
      <div className={`mq-podium ${rest.length ? "with-rest" : ""}`}>
        <ol className="mq-steps">
          {steps.map(({ s, place }) => (
            <li key={s.id} className={`p${place}`}>
              <Mirror file={s.avatar} lit />
              <span className="nm">{s.nickname}</span>
              <span className="pts">{s.score}</span>
              <span className="block">{s.rank}</span>
            </li>
          ))}
        </ol>
        {rest.length > 0 && (
          <div className="mq-rest">
            <Standings rows={rest} title="The rest of the cast" final />
          </div>
        )}
      </div>
    </>
  );
};
