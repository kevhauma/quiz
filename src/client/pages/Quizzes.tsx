// My quizzes: list, new, edit, delete, Start (PC or phone control), and the running room if there is one.
import { useEffect, useState } from "react";
import { api, navigate, type ApiError } from "../lib.ts";
import { Button, Icon, Link, Page } from "../ui.tsx";

type Summary = { id: number; title: string; questionCount: number; updatedAt: number };
type Links = { code: string; displayUrl: string; remoteUrl: string };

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
      if (confirm("End your running room?")) navigate((await create(true)).displayUrl);
    }
  };

  const remove = async (quiz: Summary) => {
    if (!confirm(`Delete "${quiz.title}"? This can't be undone.`)) return;
    await api(`/api/quizzes/${quiz.id}`, { method: "DELETE" });
    load();
  };

  const endLive = async () => {
    if (!confirm("End your running room for everyone?")) return;
    await api("/api/rooms/live", { method: "DELETE" });
    load();
  };

  if (loggedOut)
    return (
      <Page title="My quizzes">
        <div className="wk-panel wk-center">
          <p>Log in to make and host quizzes.</p>
          <a className="wk-btn go" href="/auth/discord">Log in with Discord</a>
        </div>
      </Page>
    );

  return (
    <Page title="My quizzes">
      {error && (
        <p className="wk-err" role="alert">
          {error}
        </p>
      )}
      {live && (
        // The running room is the one sign that's always lit: its bulbs chase.
        <section className="mq-frame wk-live" aria-label="Running room">
          <div className="in">
            <p>
              Running room <b>{live.code}</b>
            </p>
            <div className="wk-actions">
              <Link to={live.displayUrl} className="wk-btn go">Open display</Link>
              <Link to={live.remoteUrl} className="wk-btn">Open remote</Link>
              <Button onClick={endLive}>End room</Button>
            </div>
          </div>
        </section>
      )}
      {quizzes?.length === 0 ? (
        <div className="mq-frame wk-show wk-none">
          <div className="in">
            <p>No quizzes yet. Make your first one.</p>
            <Link to="/quizzes/new" className="wk-btn go">{Icon.plus} New quiz</Link>
          </div>
        </div>
      ) : (
        quizzes && (
          <>
            <p className="wk-lead">
              <Link to="/quizzes/new" className="wk-btn go">{Icon.plus} New quiz</Link>
            </p>
            {/* Every quiz its own sign; its bulbs light up when you point at it. */}
            <ul className="wk-shows">
              {quizzes.map((quiz) => (
                <li key={quiz.id} className="mq-frame wk-show">
                  <div className="in">
                    <div>
                      <h2>{quiz.title}</h2>
                      <p className="wk-meta">
                        {quiz.questionCount} {quiz.questionCount === 1 ? "question" : "questions"}
                      </p>
                    </div>
                    <div className="wk-actions">
                      <Link to={`/quizzes/${quiz.id}`} className="wk-btn">Edit</Link>
                      <Button onClick={() => remove(quiz)}>Delete</Button>
                      <span className="sp" />
                      <Button primary onClick={() => startRoom(quiz.id, "pc")}>Start (PC control)</Button>
                      <Button primary onClick={() => startRoom(quiz.id, "phone")}>Start (phone control)</Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )
      )}
    </Page>
  );
}
