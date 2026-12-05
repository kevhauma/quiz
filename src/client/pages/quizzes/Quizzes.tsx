// My quizzes: list, new, edit, delete, Start (PC or phone control), and the running room if there is one.
import { useEffect, useState } from "react";
import { api, navigate, type ApiError } from "../../lib.ts";
import { Icon, Link, Page } from "../../ui.tsx";
import { EmptyQuizzes } from "./EmptyQuizzes.tsx";
import { LiveSection } from "./LiveSection.tsx";
import { LoggedOut } from "./LoggedOut.tsx";
import { QuizRow } from "./QuizRow.tsx";

export type Summary = { id: number; title: string; questionCount: number; updatedAt: number };
export type Links = { code: string; displayUrl: string; remoteUrl: string };

export default function Quizzes() {
  const [quizzes, setQuizzes] = useState<Summary[] | null>(null);
  const [live, setLive] = useState<Links | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loggedOut, setLoggedOut] = useState(false);

  const load = () =>
    Promise.all([api<Summary[]>("/api/quizzes"), api<Links | null>("/api/rooms/live")]).then(
      ([list, running]) => {
        setQuizzes(list);
        setLive(running);
      },
      (e: ApiError) => (e.status === 401 ? setLoggedOut(true) : setError(e.message)),
    );
  useEffect(() => void load(), []);

  const startRoom = async (quizId: number, mode: "pc" | "phone") => {
    const create = (replace: boolean) => api<Links>("/api/rooms", { method: "POST", body: { quizId, mode, replace } });
    try {
      navigate((await create(false)).displayUrl);
    } catch (e) {
      const err = e as ApiError;
      if (err.status !== 409) return setError(err.message);
      if (confirm("End your running room?")) create(true).then((links) => navigate(links.displayUrl), (e: ApiError) => setError(e.message));
    }
  };

  const fail = (e: ApiError) => setError(e.message);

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
      {quizzes?.length === 0 ? (
        <EmptyQuizzes />
      ) : (
        quizzes && (
          <>
            <p className="wk-lead">
              <Link to="/quizzes/new" className="wk-btn go">{Icon.plus} New quiz</Link>
            </p>
            {/* Every quiz its own sign; its bulbs light up when you point at it. */}
            <ul className="wk-shows">
              {quizzes.map((quiz) => (
                <QuizRow key={quiz.id} quiz={quiz} onDelete={() => remove(quiz)} onStart={(mode) => startRoom(quiz.id, mode)} onError={setError} />
              ))}
            </ul>
          </>
        )
      )}
    </Page>
  );
}
