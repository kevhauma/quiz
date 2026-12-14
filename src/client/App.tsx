import { Fragment, type ReactNode } from "react";
import { usePath } from "./lib.ts";
import PoolReview from "./pages/admin/PoolReview.tsx";
import UserQuizzes from "./pages/admin/UserQuizzes.tsx";
import Users from "./pages/admin/Users.tsx";
import Display from "./pages/display/Display.tsx";
import Editor from "./pages/editor/Editor.tsx";
import Player from "./pages/player/Player.tsx";
import Pool from "./pages/pool/Pool.tsx";
import Quizzes from "./pages/quizzes/Quizzes.tsx";
import Remote from "./pages/remote/Remote.tsx";
import { Account } from "./pages/static/Account.tsx";
import { Landing } from "./pages/static/Landing.tsx";
import { Privacy } from "./pages/static/Privacy.tsx";
import { Link } from "./ui.tsx";

const routes: [RegExp, (match: RegExpMatchArray) => ReactNode][] = [
  [/^\/$/, () => <Landing />],
  [/^\/quizzes$/, () => <Quizzes />],
  [/^\/quizzes\/(new|\d+)$/, (m) => <Editor id={m[1]!} />],
  [/^\/pool$/, () => <Pool />],
  [/^\/account$/, () => <Account />],
  [/^\/privacy$/, () => <Privacy />],
  [/^\/admin$/, () => <Users />],
  [/^\/admin\/pool$/, () => <PoolReview />],
  [/^\/admin\/users\/(\d+)$/, (m) => <UserQuizzes id={m[1]!} />],
  [/^\/display\/([\w-]+)$/, (m) => <Display token={m[1]!} />],
  [/^\/remote\/([\w-]+)$/, (m) => <Remote token={m[1]!} />],
  [/^\/join\/(\w{1,6})$/, (m) => <Player code={m[1]!.toUpperCase()} />],
];

export const App = () => {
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
};
