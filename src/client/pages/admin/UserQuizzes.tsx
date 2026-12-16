// Super admin: one account and its quizzes, each opening to its questions with every option's points.
import { useEffect, useState } from "react";
import { api, type ApiError } from "../../lib.ts";
import { Link, Page, signed } from "../../ui.tsx";
import type { Question } from "../../../shared/protocol.ts";

type UserDetail = { id: number; name: string; discordId: string; createdAt: number; quizzes: { id: number; title: string; questions: Question[]; updatedAt: number }[] };

export default function UserQuizzes({ id }: { id: string }) {
  const [user, setUser] = useState<UserDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => void api<UserDetail>(`/api/admin/users/${id}`).then(setUser, (e: ApiError) => setError(e.message)), [id]);

  return (
    <Page title={user ? `${user.name}'s quizzes` : "Quizzes"}>
      <div className="wk-panel space-y-4">
        <p>
          <Link to="/admin">All users</Link>
        </p>
        {error && (
          <p className="wk-err" role="alert">
            {error}
          </p>
        )}
        {user && (
          <>
            <p className="wk-meta">
              {user.discordId} · joined {new Date(user.createdAt).toLocaleDateString()}
            </p>
            {user.quizzes.length === 0 && <p className="wk-meta">No quizzes yet.</p>}
            <ul className="space-y-2">
              {user.quizzes.map((quiz) => (
                <li key={quiz.id}>
                  <details>
                    <summary className="cursor-pointer">
                      <h2 className="inline">{quiz.title}</h2>
                      <span className="wk-meta">
                        {" "}
                        · {quiz.questions.length} {quiz.questions.length === 1 ? "question" : "questions"} · updated {new Date(quiz.updatedAt).toLocaleDateString()}
                      </span>
                    </summary>
                    <ol className="mt-3 ml-6 list-decimal space-y-3">
                      {quiz.questions.map((question, i) => (
                        <li key={i}>
                          <p>{question.text}</p>
                          {question.image && <img className="my-2 max-h-40" src={question.image.small ?? question.image.src} alt="" />}
                          {question.type === "free" ? (
                            <p className="wk-meta">
                              Free answer: prizes {question.prizes.join(", ")}, penalty {question.penalty}
                            </p>
                          ) : (
                            <ul className="wk-meta">
                              {question.options.map((option, j) => (
                                <li key={j}>
                                  {option.text} ({signed(option.points)})
                                </li>
                              ))}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ol>
                  </details>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Page>
  );
}
