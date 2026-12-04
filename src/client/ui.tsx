// Shared building blocks. Game screens use the Broadway classes in broadway.css; home and the quizmaster screens
// (Stage, Page, Button) use its .wk work-screen classes. Option numbers and colours are fixed by PRODUCT.md.
import { useCallback, useEffect, useLayoutEffect, useState, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from "react";
import QRCode from "qrcode";
import { REACTIONS, type ClientMessage, type Standing, type View } from "../shared/protocol.ts";
import { navigate, usePath, type Gone } from "./lib.ts";

// 8 colour roles cycle; text on a face uses that colour's ink token.
export const optStyle = (i: number) => ({ "--c": `var(--color-c${(i % 8) + 1})`, "--ci": `var(--color-i${(i % 8) + 1})` }) as CSSProperties;
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
export const pointsLabel = signed;
export const scoreKind = (n: number) => (n > 0 ? "pos" : n < 0 ? "neg" : "zero");

export const Link = ({ to, children, className, ...rest }: { to: string; children: ReactNode; className?: string } & AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a
    href={to}
    className={className ?? "text-gold-lt underline underline-offset-4"}
    onClick={(event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      navigate(to);
    }}
    {...rest}
  >
    {children}
  </a>
);

// Buttons on the work screens (.wk-btn in broadway.css): gold when primary, a round icon button with `icon`.
export const Button = ({ primary, icon, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean; icon?: boolean }) => (
  <button type="button" className={`wk-btn ${primary ? "go" : ""} ${icon ? "icon" : ""} ${className}`} title={icon ? props["aria-label"] : undefined} {...props} />
);

// Home and the quizmaster screens on the full stage: velvet, a valance with the nav, gold pilasters and tied-back
// drapes on wide screens, and a plank floor with footlights.
export const Stage = ({ nav = true, className = "", children }: { nav?: boolean; className?: string; children: ReactNode }) => {
  const path = usePath();
  const item = (to: string, label: string) => (
    <Link to={to} className="" aria-current={path === to ? "page" : undefined}>
      {label}
    </Link>
  );
  return (
    <div className={`bw wk ${className}`}>
      <div className="wk-set" aria-hidden="true">
        <i className="pil pl" /> <i className="pil pr" /> <i className="drape dl" /> <i className="drape dr" /> <i className="tie tl" /> <i className="tie tr" />
      </div>
      <header className="wk-val">
        {nav && (
          <nav aria-label="Main">
            <Link to="/" className="brand">Quiz</Link>
            {item("/quizzes", "My quizzes")}
            {item("/account", "Account")}
          </nav>
        )}
      </header>
      <main className="wk-col">{children}</main>
      <footer className="wk-floor">
        <Link to="/privacy" className="">Privacy</Link>
      </footer>
    </div>
  );
};

// The hanging sign at the top of a stage page: two chains, a gold frame of chasing bulbs, and an optional plaque.
export const HangingSign = ({ plaque, children }: { plaque?: ReactNode; children: ReactNode }) => (
  <header className="wk-hang">
    <i className="mq-chain cl" aria-hidden="true" />
    <i className="mq-chain cr" aria-hidden="true" />
    <div className="mq-frame wk-sign">
      <div className="in">{children}</div>
    </div>
    {plaque}
  </header>
);

// A quizmaster page. `sign` replaces the title in the sign (the editor puts the quiz title field there), and the
// page title then moves to the plaque under it.
export const Page = ({ title, sign, children }: { title: string; sign?: ReactNode; children: ReactNode }) => (
  <Stage>
    <HangingSign plaque={sign && <h1 className="mq-plaque">{title}</h1>}>{sign ?? <h1>{title}</h1>}</HangingSign>
    {children}
  </Stage>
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
  // Editor tools: one 24-unit grid, 2.4 stroke, round caps.
  moveUp: <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  moveDown: <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-6-6 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  copy: <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round"><rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2" /><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5" /></g></svg>,
  trash: <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5m4-5.5v5.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  close: <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>,
  plus: <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>,
  grip: <svg className="ic" viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="9" cy="6" r="1.8" /><circle cx="15" cy="6" r="1.8" /><circle cx="9" cy="12" r="1.8" /><circle cx="15" cy="12" r="1.8" /><circle cx="9" cy="18" r="1.8" /><circle cx="15" cy="18" r="1.8" /></g></svg>,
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

// Take the phase's primary step, but confirm before closing a question while players still haven't answered.
export const takeAction = (view: View, send: (m: ClientMessage) => void) => {
  const primary = primaryAction(view);
  if (!primary || primary.disabled) return;
  const waiting = view.players.filter((p) => !p.answered).length;
  const warn = `${waiting} ${waiting === 1 ? "player hasn't" : "players haven't"} answered yet. Close the question?`;
  if (primary.action === "close" && waiting > 0 && !confirm(warn)) return;
  send({ type: "host", action: primary.action });
};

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

// Reactions: a bar players tap to send an emoji, and a layer of emojis that drift up and fade on every screen.
export const ReactionBar = ({ send }: { send: (m: ClientMessage) => void }) => (
  <div className="react-bar" aria-label="Send a reaction">
    {REACTIONS.map((emoji) => (
      <button key={emoji} type="button" aria-label={`React ${emoji}`} onClick={() => send({ type: "react", emoji })}>
        {emoji}
      </button>
    ))}
  </div>
);

let nextFloatId = 0;
export const useReactionFloats = () => {
  const [floats, setFloats] = useState<{ id: number; emoji: string; x: number }[]>([]);
  const push = useCallback((emoji: string) => {
    const id = nextFloatId++;
    const x = 4 + Math.floor(Math.random() * 92);
    setFloats((current) => [...current, { id, emoji, x }]);
    setTimeout(() => setFloats((current) => current.filter((f) => f.id !== id)), 2600);
  }, []);
  return [floats, push] as const;
};

export const ReactionFloats = ({ floats }: { floats: { id: number; emoji: string; x: number }[] }) => (
  <div className="mq-floats" aria-hidden="true">
    {floats.map((f) => (
      <span key={f.id} style={{ left: `${f.x}%` }}>
        {f.emoji}
      </span>
    ))}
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
