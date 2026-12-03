// Quiz editor: title, and per question its text and 2–16 options (text + points), ↑/↓, duplicate, delete. One Save.
import { useEffect, useState } from "react";
import { api, navigate, type ApiError } from "../lib.ts";
import { Button, Icon, optStyle, Page, scoreKind } from "../ui.tsx";

type Option = { text: string; points: number };
type Question = { text: string; options: Option[] };
type Quiz = { title: string; questions: Question[] };

const blankQuestion = (): Question => ({ text: "", options: [{ text: "", points: 1000 }, { text: "", points: 0 }] });

// "questions.1.options.0.text" → "Question 2, option 1"
const describe = (path: string) =>
  path
    .replace(/^questions\.(\d+)/, (_, q) => `Question ${Number(q) + 1}`)
    .replace(/\.options\.(\d+)/, (_, o) => `, option ${Number(o) + 1}`)
    .replace(/\.(text|points|options)$/, "")
    .replace(/^title$/, "Title") || "Quiz";

const move = <T,>(list: T[], from: number, to: number) => {
  if (to < 0 || to >= list.length) return list;
  const copy = [...list];
  copy.splice(to, 0, ...copy.splice(from, 1));
  return copy;
};

export default function Editor({ id }: { id: string }) {
  const isNew = id === "new";
  const [quiz, setQuiz] = useState<Quiz | null>(isNew ? { title: "", questions: [blankQuestion()] } : null);
  const [status, setStatus] = useState<{ error?: string; issues?: ApiError["issues"]; saved?: boolean }>({});
  const [drag, setDrag] = useState<{ qi: number; oi: number } | null>(null);

  useEffect(() => {
    if (!isNew) api<Quiz>(`/api/quizzes/${id}`).then(setQuiz, (e: ApiError) => setStatus({ error: e.message }));
  }, [id, isNew]);

  if (!quiz)
    return (
      <Page title="Edit quiz">
        <p className={status.error ? "wk-err" : "wk-note"}>{status.error ?? "Loading…"}</p>
      </Page>
    );

  const setQuestions = (questions: Question[]) => setQuiz({ ...quiz, questions });
  const setQuestion = (qi: number, question: Question) => setQuestions(quiz.questions.map((q, i) => (i === qi ? question : q)));

  const save = async () => {
    setStatus({});
    try {
      if (isNew) {
        const { id: created } = await api<{ id: number }>("/api/quizzes", { method: "POST", body: quiz });
        navigate(`/quizzes/${created}`, true);
      } else await api(`/api/quizzes/${id}`, { method: "PUT", body: quiz });
      setStatus({ saved: true });
    } catch (e) {
      const err = e as ApiError;
      setStatus({ error: err.message, issues: err.issues });
    }
  };

  // The editor previews the stage: the title sits in the hanging sign, each question in a sign face, each option is
  // its answer sign (lit while you edit it), and its points are the seal it gets at the reveal.
  return (
    <Page
      title={isNew ? "New quiz" : "Edit quiz"}
      sign={
        // A one-row textarea so a long title wraps in the sign; line breaks are kept out.
        <textarea
          className="wk-title-in"
          rows={1}
          aria-label="Quiz title"
          placeholder="Quiz title"
          maxLength={100}
          value={quiz.title}
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          onChange={(e) => setQuiz({ ...quiz, title: e.target.value.replace(/\s*\n\s*/g, " ") })}
        />
      }
    >
      <ol className="wk-qs">
        {quiz.questions.map((question, qi) => (
          <li key={qi} className="wk-q">
            <div className="wk-q-hd">
              <h2 className="wk-plq">Question {qi + 1}</h2>
              <Button icon aria-label="Move up" disabled={qi === 0} onClick={() => setQuestions(move(quiz.questions, qi, qi - 1))}>
                {Icon.moveUp}
              </Button>
              <Button icon aria-label="Move down" disabled={qi === quiz.questions.length - 1} onClick={() => setQuestions(move(quiz.questions, qi, qi + 1))}>
                {Icon.moveDown}
              </Button>
              <Button icon aria-label="Duplicate" disabled={quiz.questions.length >= 100} onClick={() => setQuestions(quiz.questions.toSpliced(qi + 1, 0, structuredClone(question)))}>
                {Icon.copy}
              </Button>
              <Button icon aria-label="Delete" disabled={quiz.questions.length <= 1} onClick={() => setQuestions(quiz.questions.toSpliced(qi, 1))}>
                {Icon.trash}
              </Button>
            </div>
            <textarea className="wk-qtext" aria-label={`Question ${qi + 1}`} rows={2} maxLength={300} placeholder="Question" value={question.text} onChange={(e) => setQuestion(qi, { ...question, text: e.target.value })} />
            <ol className="wk-opts">
              {question.options.map((option, oi) => {
                const setOption = (next: Option) => setQuestion(qi, { ...question, options: question.options.map((o, i) => (i === oi ? next : o)) });
                return (
                  <li
                    key={oi}
                    className={`wk-opt ${drag?.qi === qi && drag.oi === oi ? "dragging" : ""}`}
                    onDragOver={(e) => drag?.qi === qi && e.preventDefault()}
                    onDrop={() => {
                      if (drag?.qi === qi) setQuestion(qi, { ...question, options: move(question.options, drag.oi, oi) });
                      setDrag(null);
                    }}
                  >
                    <span draggable onDragStart={() => setDrag({ qi, oi })} onDragEnd={() => setDrag(null)} aria-label={`Reorder option ${oi + 1}`} className="wk-grip">
                      {Icon.grip}
                    </span>
                    <div className="tix" style={optStyle(oi)} data-score={scoreKind(option.points)}>
                      <span className="chip">{oi + 1}</span>
                      <input className="txt" maxLength={100} placeholder={`Option ${oi + 1}`} value={option.text} onChange={(e) => setOption({ ...option, text: e.target.value })} />
                      <span className="wk-seal">
                        <input
                          type="number"
                          step={1}
                          min={-1000}
                          max={1000}
                          aria-label={`Points for option ${oi + 1}`}
                          value={option.points}
                          onChange={(e) => setOption({ ...option, points: Number(e.target.value) })}
                        />
                      </span>
                    </div>
                    <Button icon aria-label={`Remove option ${oi + 1}`} disabled={question.options.length <= 2} onClick={() => setQuestion(qi, { ...question, options: question.options.toSpliced(oi, 1) })}>
                      {Icon.close}
                    </Button>
                  </li>
                );
              })}
            </ol>
            <Button className="wk-add" disabled={question.options.length >= 16} onClick={() => setQuestion(qi, { ...question, options: [...question.options, { text: "", points: 0 }] })}>
              {Icon.plus} Add option
            </Button>
          </li>
        ))}
      </ol>

      {/* The host bar from the TV, docked to the bottom while you scroll. */}
      <div className="wk-dock">
        <span className="ttl">{quiz.title}</span>
        {status.saved && <span className="ok">Saved.</span>}
        <Button disabled={quiz.questions.length >= 100} onClick={() => setQuestions([...quiz.questions, blankQuestion()])}>
          {Icon.plus} Add question
        </Button>
        <Button primary onClick={save}>
          Save
        </Button>
      </div>
      {status.error && (
        <div className="wk-err" role="alert">
          <p>{status.error}</p>
          <ul className="list-disc pl-5">
            {status.issues?.map((issue, i) => (
              <li key={i}>
                {describe(issue.path)}: {issue.message}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Page>
  );
}
