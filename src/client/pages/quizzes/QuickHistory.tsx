import { useState } from "react";
import { Bulbs, Button, Icon } from "../../ui.tsx";
import { Attribution } from "./QuickQuiz.tsx";
import { QuizHistory, type PastGame } from "./QuizHistory.tsx";

// Past quick-quiz games, in one sign below the quizzes.
export const QuickHistory = ({ games }: { games: PastGame[] }) => {
  const [open, setOpen] = useState(false);
  return (
    <section className="mq-frame wk-show" aria-label="Quick quizzes">
      <Bulbs />
      <div className="in">
        <div className="wk-actions">
          <div>
            <h2>Quick quizzes</h2>
            <p className="wk-meta">
              {games.length} {games.length === 1 ? "game" : "games"}
            </p>
          </div>
          <span className="sp" />
          <Button icon aria-label="History" aria-expanded={open} onClick={() => setOpen(!open)}>{Icon.history}</Button>
        </div>
        {open && <QuizHistory games={games} credit={<Attribution />} />}
      </div>
    </section>
  );
};
