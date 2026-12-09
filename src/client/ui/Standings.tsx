import type { CSSProperties } from "react";
import type { Standing } from "../../shared/protocol.ts";
import { scoreKind, signed } from "./format.ts";
import { Avatar } from "./Avatar.tsx";
import { Movement } from "./Movement.tsx";
import { Bulbs } from "./Bulbs.tsx";

const byNickname = (a: Standing, b: Standing) => a.nickname.localeCompare(b.nickname, undefined, { sensitivity: "base" });

// The scoreboard. Rows sit at their old place (by the score before this question) until an `is-settled` ancestor
// moves them to the new one; totals count up from the old score. `final` drops the +N and ▲/▼ (podium).
export const Standings = ({ rows, highlight, title, final }: { rows: Standing[]; highlight?: string | null; title?: string; final?: boolean }) => {
  const cols = title && rows.length > 8 ? 2 : 1; // the TV board splits in two columns; the phone scrolls
  const per = Math.ceil(rows.length / cols) || 1;
  const before = rows.toSorted((a, b) => b.score - b.gain - (a.score - a.gain) || byNickname(a, b)).map((s) => s.id);
  const list = (
    <ol className={`rows ${cols === 2 ? "cols2" : ""}`} style={{ "--cols": cols, "--per": per } as CSSProperties}>
      {rows.map((s, a) => {
        const b = final ? a : before.indexOf(s.id);
        const style = { "--bx": Math.floor(b / per), "--by": b % per, "--ax": Math.floor(a / per), "--ay": a % per, "--from": final ? s.score : s.score - s.gain, "--to": s.score } as CSSProperties;
        return (
          <li key={s.id} className={`row ${s.id === highlight ? "me" : ""}`} style={style}>
            <span className="rk">
              <span className="rk-b">{final ? s.rank : s.prevRank}</span>
              <span className="rk-a">{s.rank}</span>
            </span>
            <span className="ra">
              <Avatar file={s.avatar} />
            </span>
            <span className="nm">{s.nickname}</span>
            {!final && <span className={`gain ${scoreKind(s.gain)}`}>{signed(s.gain)}</span>}
            <span className="count" aria-hidden="true" />
            <span className="sr-only">{s.score} points</span>
            {!final && <Movement s={s} />}
          </li>
        );
      })}
    </ol>
  );
  return title ? (
    <section className="mq-board mq-frame" aria-label="Scoreboard">
      <Bulbs />
      <div className="in">
        <h3>{title}</h3>
        {list}
      </div>
    </section>
  ) : (
    <section className="stand mq-frame" aria-label="Scoreboard">
      <Bulbs />
      <div className="in">{list}</div>
    </section>
  );
};
