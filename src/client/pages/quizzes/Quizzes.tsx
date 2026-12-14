// My quizzes: list, new, edit, delete, Start (PC or phone control), and the running room if there is one.
import { useEffect, useState } from "react";
import { api, navigate, type ApiError } from "../../lib.ts";
import { Icon, Link, Page } from "../../ui.tsx";
import { EmptyQuizzes } from "./EmptyQuizzes.tsx";
import { LiveSection } from "./LiveSection.tsx";
import { LoggedOut } from "./LoggedOut.tsx";
import { QuickHistory } from "./QuickHistory.tsx";
import { QuickQuiz, type QuickStart } from "./QuickQuiz.tsx";
import type { PastGame } from "./QuizHistory.tsx";
import { QuizRow } from "./QuizRow.tsx";

export type Summary = { id: number; title: string; questionCount: number; updatedAt: number };
export type Links = { code: string; displayUrl: string; remoteUrl: string };

export default function Quizzes() {
  const [quizzes, setQuizzes] = useState<Summary[] | null>(null);
  const [live, setLive] = useState<Links | null>(null);
  const [quickGames, setQuickGames] = useState<PastGame[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loggedOut, setLoggedOut] = useState(false);

  const load = () =>
    Promise.all([api<Summary[]>("/api/quizzes"), api<Links | null>("/api/rooms/live"), api<PastGame[]>("/api/rooms/quick/results")]).then(
      ([list, running, games]) => {
        setQuizzes(list);
        setLive(running);
        setQuickGames(games);
      },
      (e: ApiError) => (e.status === 401 ? setLoggedOut(true) : setError(e.message)),
    );
  useEffect(() => void load(), []);

  // Rejects with the ApiError, for the caller to show.
  const startRoom = async (path: string, body: object) => {
    const create = (replace: boolean) => api<Links>(path, { method: "POST", body: { ...body, replace } });
    let links: Links;
    try {
      links = await create(false);
    } catch (e) {
      if ((e as ApiError).status !== 409 || !confirm("End your running room?")) throw e;
      links = await create(true);
    }
    navigate(links.displayUrl);
  };

  const fail = (e: ApiError) => setError(e.message);

  const startQuiz = (quizId: number, mode: "pc" | "phone") => startRoom("/api/rooms", { quizId, mode }).catch(fail);
  const startQuick = (start: QuickStart) => startRoom("/api/rooms/quick", start);

  const remove = (quiz: Summary) => {
    if (confirm(`Delete "${quiz.title}"? This can't be undone.`)) api(`/api/quizzes/${quiz.id}`, { method: "DELETE" }).then(load, fail);
  };

  const endLive = () => {
    if (confirm("End your running room for everyone?")) api("/api/rooms/live", { method: "DELETE" }).then(load, fail);
  };

  if (loggedOut) return <LoggedOut />;

  return (
    <Page title="My quizzes">
      {error && (
        <p className="wk-err" role="alert">
          {error}
        </p>
      )}
      {live && <LiveSection live={live} onEnd={endLive} />}
      {quizzes && (
        <div className="wk-lead">
          <Link to="/pool" className="wk-btn">Question pool</Link>
          <QuickQuiz onStart={startQuick} />
          {quizzes.length > 0 && <Link to="/quizzes/new" className="wk-btn go">{Icon.plus} New quiz</Link>}
        </div>
      )}
      {quizzes?.length === 0 ? (
        <EmptyQuizzes />
      ) : (
        // Every quiz its own sign; its bulbs light up when you point at it.
        quizzes && (
          <ul className="wk-shows">
            {quizzes.map((quiz) => (
              <QuizRow key={quiz.id} quiz={quiz} onDelete={() => remove(quiz)} onStart={(mode) => startQuiz(quiz.id, mode)} onError={setError} />
            ))}
          </ul>
        )
      )}
      {quickGames.length > 0 && <QuickHistory games={quickGames} />}
    </Page>
  );
}
