import { useState } from "react";
import { api, type ApiError } from "../../lib.ts";
import { Bulbs, Button, Link } from "../../ui.tsx";
import { QuizHistory, type PastGame } from "./QuizHistory.tsx";
import type { Summary } from "./Quizzes.tsx";

// One quiz as a lit sign: its title and question count, with edit, delete, history and the two Start buttons.
export const QuizRow = ({
  quiz, onDelete, onStart, onError,
}: { quiz: Summary; onDelete: () => void; onStart: (mode: "pc" | "phone") => void; onError: (message: string) => void }) => {
  const [games, setGames] = useState<PastGame[] | null>(null);
  const [open, setOpen] = useState(false);

  const toggleHistory = () => {
    setOpen((shown) => !shown);
    if (!games) api<PastGame[]>(`/api/quizzes/${quiz.id}/results`).then(setGames, (e: ApiError) => onError(e.message));
  };

  return (
    <li className="mq-frame wk-show">
      <Bulbs />
      <div className="in">
        <div>
          <h2>{quiz.title}</h2>
          <p className="wk-meta">
            {quiz.questionCount} {quiz.questionCount === 1 ? "question" : "questions"}
          </p>
        </div>
        <div className="wk-actions">
          <Link to={`/quizzes/${quiz.id}`} className="wk-btn">Edit</Link>
          <Button onClick={onDelete}>Delete</Button>
          <Button onClick={toggleHistory}>History</Button>
          <span className="sp" />
          <Button primary onClick={() => onStart("pc")}>Start (PC control)</Button>
          <Button primary onClick={() => onStart("phone")}>Start (phone control)</Button>
        </div>
        {open && games && <QuizHistory games={games} />}
      </div>
    </li>
  );
};
