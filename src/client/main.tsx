import { Fragment, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
// Self-hosted fonts (no Google Fonts CDN: PRODUCT.md promises no tracking).
import "@fontsource/alfa-slab-one/400.css";
import "@fontsource/josefin-sans/600.css";
import "@fontsource/josefin-sans/700.css";
import "./index.css";
import { usePath } from "./lib.ts";
import Display from "./pages/Display.tsx";
import Editor from "./pages/Editor.tsx";
import Player from "./pages/Player.tsx";
import Quizzes from "./pages/Quizzes.tsx";
import Remote from "./pages/Remote.tsx";
import { Account, Landing, Privacy } from "./pages/Static.tsx";
import { Link } from "./ui.tsx";

const routes: [RegExp, (match: RegExpMatchArray) => ReactNode][] = [
  [/^\/$/, () => <Landing />],
  [/^\/quizzes$/, () => <Quizzes />],
  [/^\/quizzes\/(new|\d+)$/, (m) => <Editor id={m[1]!} />],
  [/^\/account$/, () => <Account />],
  [/^\/privacy$/, () => <Privacy />],
  [/^\/display\/([\w-]+)$/, (m) => <Display token={m[1]!} />],
  [/^\/remote\/([\w-]+)$/, (m) => <Remote token={m[1]!} />],
  [/^\/join\/(\w{1,6})$/, (m) => <Player code={m[1]!.toUpperCase()} />],
];

function App() {
  const path = usePath();
  for (const [pattern, render] of routes) {
    const match = path.match(pattern);
    // Keyed by path, so moving between rooms (Play again) starts a fresh screen and socket.
    if (match) return <Fragment key={path}>{render(match)}</Fragment>;
  }
  return (
    <main className="p-6">
      <p>Nothing here. <Link to="/">Go home</Link></p>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
