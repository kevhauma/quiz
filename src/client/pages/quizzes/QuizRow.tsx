import { useState } from "react";
import { api } from "../../lib.ts";
import { Button, Link } from "../../ui.tsx";
import { QuizHistory, type PastGame } from "./QuizHistory.tsx";
import type { Summary } from "./Quizzes.tsx";

// One quiz as a lit sign: its title and question count, with edit, delete, history and the two Start buttons.
export const QuizRow = ({ quiz, onDelete, onStart }: { quiz: Summary; onDelete: () => void; onStart: (mode: "pc" | "phone") => void }) => {
  const [games, setGames] = useState<PastGame[] | null>(null);
  const [open, setOpen] = useState(false);

  const toggleHistory = async () => {
    setOpen((shown) => !shown);
    if (!games) setGames(await api<PastGame[]>(`/api/quizzes/${quiz.id}/results`));
  };

  return (
    <li className="mq-frame wk-show">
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
