// My quizzes: list, new, edit, delete, Start (PC or phone control), and the running room if there is one.
import { useEffect, useState } from "react";
import { api, navigate, type ApiError } from "../lib.ts";
import { Button, Link, Page } from "../ui.tsx";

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
        <p>
          <a className="text-gold-lt underline underline-offset-4" href="/auth/discord">Log in with Discord</a> to make and host quizzes.
        </p>
      </Page>
    );

  return (
    <Page title="My quizzes">
      {error && <p className="mb-4 text-bad">{error}</p>}
      {live && (
        <section className="mb-6 flex flex-wrap items-center gap-3 rounded-md border border-gold/30 p-3">
          <span>
            Running room <b className="font-slab tracking-widest">{live.code}</b>
          </span>
          <Link to={live.displayUrl}>Open display</Link>
          <Link to={live.remoteUrl}>Open remote</Link>
          <Button onClick={endLive}>End room</Button>
        </section>
      )}
      <p className="mb-4">
        <Link to="/quizzes/new">New quiz</Link>
      </p>
      {quizzes?.length === 0 && <p>No quizzes yet. Make your first one.</p>}
      <ul className="space-y-2">
        {quizzes?.map((quiz) => (
          <li key={quiz.id} className="flex flex-wrap items-center gap-3 rounded-md border border-gold/30 p-3">
            <span className="flex-1">
              <b>{quiz.title}</b> · {quiz.questionCount} {quiz.questionCount === 1 ? "question" : "questions"}
            </span>
            <Link to={`/quizzes/${quiz.id}`}>Edit</Link>
            <Button onClick={() => remove(quiz)}>Delete</Button>
            <Button primary onClick={() => startRoom(quiz.id, "pc")}>Start (PC control)</Button>
            <Button primary onClick={() => startRoom(quiz.id, "phone")}>Start (phone control)</Button>
          </li>
        ))}
      </ul>
    </Page>
  );
}
