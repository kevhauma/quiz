import { useRef, useState } from "react";
import { api, type ApiError } from "../../lib.ts";
import { Bulbs, Button, Icon, Link } from "../../ui.tsx";
import { QuizHistory, type PastGame } from "./QuizHistory.tsx";
import type { Summary } from "./Quizzes.tsx";

export const modes = [
  { mode: "phone", icon: Icon.phone, label: "Phone control", text: "Scan a QR code and your phone becomes the remote. The screen shows no controls." },
  { mode: "pc", icon: Icon.pc, label: "PC control", text: "The controls sit along the bottom of the display. One device does everything." },
] as const;

// One quiz as a lit sign: its title and question count, edit, delete and history icons, and Start, which asks how you'll control the room.
export const QuizRow = ({
  quiz, onDelete, onStart, onError,
}: { quiz: Summary; onDelete: () => void; onStart: (mode: "pc" | "phone") => void; onError: (message: string) => void }) => {
  const [games, setGames] = useState<PastGame[] | null>(null);
  const [open, setOpen] = useState(false);
  const picker = useRef<HTMLDialogElement>(null);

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
          <Link to={`/quizzes/${quiz.id}`} className="wk-btn icon" aria-label="Edit" title="Edit">{Icon.edit}</Link>
          <Button icon aria-label="Delete" onClick={onDelete}>{Icon.trash}</Button>
          <Button icon aria-label="History" aria-expanded={open} onClick={toggleHistory}>{Icon.history}</Button>
          <span className="sp" />
          <Button primary onClick={() => picker.current?.showModal()}>Start</Button>
        </div>
        {open && games && <QuizHistory games={games} />}
      </div>
      {/* A click on the backdrop lands on the dialog itself and closes it. */}
      <dialog ref={picker} className="wk-panel wk-pick" aria-label={`Start ${quiz.title}`} onClick={(e) => e.target === e.currentTarget && picker.current?.close()}>
        <div className="wk-pick-hd">
          <h2>How will you run it?</h2>
          <Button icon aria-label="Close" onClick={() => picker.current?.close()}>{Icon.close}</Button>
        </div>
        {modes.map(({ mode, icon, label, text }) => (
          <button key={mode} type="button" className="wk-pick-opt" onClick={() => { picker.current?.close(); onStart(mode); }}>
            {icon}
            <span><b>{label}</b>{text}</span>
          </button>
        ))}
      </dialog>
    </li>
  );
};
