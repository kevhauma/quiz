// Shared building blocks. Deliberately plain: the visual style is decided later and replaces these looks,
// not the structure. The option colours and numbering are fixed by PRODUCT.md (8 colours cycling).
import { useEffect, useState, type ReactNode } from "react";
import QRCode from "qrcode";
import type { ClientMessage, Standing, View } from "../shared/protocol.ts";
import { navigate, type Gone } from "./lib.ts";

export const OPTION_COLORS = ["#2f7bff", "#ff8a1f", "#35d04a", "#ffd21f", "#ff3b4f", "#a35bff", "#ff5fb7", "#1fd6c9"];
export const optionColor = (i: number) => OPTION_COLORS[i % OPTION_COLORS.length];

export const Link = ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
  <a
    href={to}
    className={className ?? "underline underline-offset-2"}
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
    className={`rounded px-3 py-2 font-semibold disabled:opacity-40 ${primary ? "bg-sky-500 text-slate-950" : "border border-current"} ${className}`}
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
    <h1 className="mb-4 text-2xl font-bold">{title}</h1>
    {children}
  </main>
);

export const Avatar = ({ file, size = 40 }: { file: string; size?: number }) => (
  <img src={`/avatars/${file}`} alt="" width={size} height={size} className="inline-block rounded-full" />
);

export const OptionNumber = ({ i, size = "1.6em" }: { i: number; size?: string }) => (
  <span className="inline-grid shrink-0 place-items-center rounded-full font-bold text-slate-950" style={{ width: size, height: size, background: optionColor(i) }}>
    {i + 1}
  </span>
);

export const Qr = ({ text, className = "" }: { text: string; className?: string }) => {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    QRCode.toString(text, { type: "svg", margin: 1 }).then(setSvg);
  }, [text]);
  // The SVG string comes from the QR library, never from user input.
  return <div className={`bg-white ${className}`} aria-label={`QR code for ${text}`} dangerouslySetInnerHTML={{ __html: svg }} />;
};

const movement = (s: Standing) => {
  const delta = s.prevRank - s.rank;
  return delta > 0 ? `▲${delta}` : delta < 0 ? `▼${-delta}` : "–";
};
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

export const Standings = ({ rows, highlight, showGain = true }: { rows: Standing[]; highlight?: string | null; showGain?: boolean }) => (
  <ol className="space-y-1">
    {rows.map((s) => (
      <li key={s.id} className={`flex items-center gap-3 rounded px-2 py-1 ${s.id === highlight ? "bg-amber-300 text-slate-950" : "bg-white/5"}`}>
        <span className="w-6 text-right font-bold">{s.rank}</span>
        <Avatar file={s.avatar} size={28} />
        <span className="flex-1 truncate">{s.nickname}</span>
        {showGain && <span className="w-16 text-right">{signed(s.gain)}</span>}
        <span className="w-16 text-right font-bold tabular-nums">{s.score}</span>
        <span className="w-8 text-right text-sm">{movement(s)}</span>
      </li>
    ))}
  </ol>
);

export const pointsLabel = signed;

// The step the host takes next in each phase (also bound to Space on the display in PC control).
export const primaryAction = (view: View): { action: "start" | "close" | "next" | "playAgain"; label: string; disabled?: boolean } | null =>
  view.phase === "lobby" ? { action: "start", label: "Start", disabled: !view.control?.canStart }
  : view.phase === "question" ? { action: "close", label: "Close question" }
  : view.phase === "reveal" ? { action: "next", label: view.index + 1 >= view.total ? "Show podium" : "Next question" }
  : view.phase === "podium" ? { action: "playAgain", label: "Play again" }
  : null;

export const Controls = ({ view, send }: { view: View; send: (m: ClientMessage) => void }) => {
  const primary = primaryAction(view);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button onClick={() => send({ type: "mode", mode: view.mode === "pc" ? "phone" : "pc" })}>
        {view.mode === "pc" ? "Switch to phone control" : "Switch to PC control"}
      </Button>
      <Button onClick={() => confirm("End this room for everyone?") && send({ type: "host", action: "end" })}>End room</Button>
      {primary && (
        <Button primary disabled={primary.disabled} onClick={() => send({ type: "host", action: primary.action })}>
          {primary.label}
        </Button>
      )}
    </div>
  );
};

export const GoneScreen = ({ gone }: { gone: Gone }) => (
  <main className="grid min-h-screen place-items-center bg-slate-950 p-6 text-center text-white">
    <div className="space-y-4">
      <p className="text-xl">{gone.reason}</p>
      {gone.nextCode && (
        <Link to={`/join/${gone.nextCode}`} className="inline-block rounded bg-sky-500 px-4 py-2 font-semibold text-slate-950">
          Join the new game
        </Link>
      )}
      <p>
        <Link to="/">Home</Link>
      </p>
    </div>
  </main>
);

export const Centered = ({ children }: { children: ReactNode }) => (
  <main className="grid min-h-screen place-items-center bg-slate-950 p-6 text-center text-white">{children}</main>
);
