// Shared building blocks. Game screens use the Broadway classes in broadway.css; the quizmaster screens
// (Page, Button, .field) use the same palette with standard controls. Option numbers and colours are fixed by PRODUCT.md.
import { useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode } from "react";
import QRCode from "qrcode";
import type { ClientMessage, Standing, View } from "../shared/protocol.ts";
import { navigate, type Gone } from "./lib.ts";

// 8 colour roles cycle; text on a face uses that colour's ink token.
export const optStyle = (i: number) => ({ "--c": `var(--color-c${(i % 8) + 1})`, "--ci": `var(--color-i${(i % 8) + 1})` }) as CSSProperties;
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
export const pointsLabel = signed;
export const scoreKind = (n: number) => (n > 0 ? "pos" : n < 0 ? "neg" : "zero");

export const Link = ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
  <a
    href={to}
    className={className ?? "text-gold-lt underline underline-offset-4"}
    onClick={(event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      navigate(to);
    }}
  >
    {children}
  </a>
);

export const Button = ({ primary, className = "", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }) => (
  <button
    type="button"
    className={`inline-flex min-h-11 items-center justify-center rounded-md px-4 pt-1 font-bold disabled:opacity-40 ${primary ? "bg-linear-to-b from-gold-lt to-gold text-tink hover:brightness-110" : "border border-gold/60 text-ink hover:bg-white/5"} ${className}`}
    {...props}
  />
);

export const Page = ({ title, children }: { title: string; children: ReactNode }) => (
  <main className="mx-auto max-w-3xl p-4">
    <nav className="mb-6 flex gap-4 text-sm">
      <Link to="/">Home</Link>
      <Link to="/quizzes">My quizzes</Link>
      <Link to="/account">Account</Link>
    </nav>
    <h1 className="mb-4 font-slab text-3xl text-gold-lt">{title}</h1>
    {children}
  </main>
);

export const Avatar = ({ file }: { file: string }) => <img src={`/avatars/${file}`} alt="" className="av" />;

// A round mirror ringed with bulbs; lit when the player has answered (or is you).
export const Mirror = ({ file, lit, className = "" }: { file?: string; lit?: boolean; className?: string }) => (
  <span className={`mirror ${lit ? "lit" : ""} ${className}`}>{file && <Avatar file={file} />}</span>
);

// A colour disc with the option number, for lists outside the answer signs (editor, remote).
export const OptionNumber = ({ i }: { i: number }) => (
  <span className="dot" style={optStyle(i)}>
    {i + 1}
  </span>
);

export const Icon = {
  up: <svg className="ic" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1.5 11 10H1z" fill="currentColor" /></svg>,
  down: <svg className="ic" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10.5 1 2h10z" fill="currentColor" /></svg>,
  same: <svg className="ic" viewBox="0 0 12 12" aria-hidden="true"><rect x="2" y="5" width="8" height="2" rx="1" fill="currentColor" /></svg>,
  check: <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
};

export const Movement = ({ s }: { s: Standing }) => {
  const d = s.prevRank - s.rank;
  if (d > 0) return <span className="mv up" aria-label={`up ${d}`}>{Icon.up}{d}</span>;
  if (d < 0) return <span className="mv down" aria-label={`down ${-d}`}>{Icon.down}{-d}</span>;
  return <span className="mv same" aria-label="no change">{Icon.same}</span>;
};

export const Qr = ({ text, className = "" }: { text: string; className?: string }) => {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    QRCode.toString(text, { type: "svg", margin: 1 }).then(setSvg);
  }, [text]);
  // The SVG string comes from the QR library, never from user input.
  return <div className={`qr bg-white ${className}`} role="img" aria-label={`QR code for ${text}`} dangerouslySetInnerHTML={{ __html: svg }} />;
};

// Reveal choreography (DESIGN.md): answers at 250 ms, scoreboard at 1300 ms, re-sort and count-up at 2400 ms.
// Returns the classes for the screen root; replays whenever `key` changes (a layout effect, so the end state never paints first).
const REVEAL_STEPS = ["", "is-revealed", "is-revealed is-board", "is-revealed is-board is-settled"];
export const useReveal = (key: unknown) => {
  const [step, setStep] = useState(3);
  useLayoutEffect(() => {
    if (key === null || matchMedia("(prefers-reduced-motion: reduce)").matches) return setStep(3);
    setStep(0);
    const timers = [250, 1300, 2400].map((t, i) => setTimeout(() => setStep(i + 1), t));
    return () => timers.forEach(clearTimeout);
  }, [key]);
  return key === null ? "" : REVEAL_STEPS[step];
};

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
      <div className="in">
        <h3>{title}</h3>
        {list}
      </div>
    </section>
  ) : (
    <section className="stand mq-frame" aria-label="Scoreboard">
      <div className="in">{list}</div>
    </section>
  );
};

// The step the host takes next in each phase (also bound to Space on the display in PC control).
export const primaryAction = (view: View): { action: "start" | "close" | "next" | "playAgain"; label: string; disabled?: boolean } | null =>
  view.phase === "lobby" ? { action: "start", label: "Start", disabled: !view.control?.canStart }
  : view.phase === "question" ? { action: "close", label: "Close question" }
  : view.phase === "reveal" ? { action: "next", label: view.index + 1 >= view.total ? "Podium" : "Next" }
  : view.phase === "podium" ? { action: "playAgain", label: "Play again" }
  : null;

export const endRoom = (send: (m: ClientMessage) => void) => confirm("End this room for everyone?") && send({ type: "host", action: "end" });
export const switchMode = (view: View, send: (m: ClientMessage) => void) => send({ type: "mode", mode: view.mode === "pc" ? "phone" : "pc" });

// A phone-width game screen on velvet, under a valance (player, remote, gone, loading).
export const PhonePage = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <main className="ph-page bw">
    <div className="ph">
      <i className="ph-val" aria-hidden="true" />
      <div className={`mq-p ${className}`}>{children}</div>
    </div>
  </main>
);

export const Sign = ({ children }: { children: ReactNode }) => (
  <div className="sign mq-frame">
    <div className="in">{children}</div>
  </div>
);

export const GoneScreen = ({ gone }: { gone: Gone }) => (
  <PhonePage>
    <Sign>
      <h2>Thanks for playing</h2>
    </Sign>
    <p className="note">{gone.reason}</p>
    {gone.nextCode && (
      <Link to={`/join/${gone.nextCode}`} className="mq-go">
        Join the new game
      </Link>
    )}
    <Link to="/" className="mq-go ghost">
      Join another game
    </Link>
  </PhonePage>
);

export const Centered = ({ children }: { children: ReactNode }) => (
  <PhonePage>
    <p className="note mt-[30cqw]">{children}</p>
  </PhonePage>
);
