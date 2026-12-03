// Quiz editor: title, and per question its text and 2–16 options (text + points), ↑/↓, duplicate, delete. One Save.
import { useEffect, useState } from "react";
import { api, navigate, type ApiError } from "../lib.ts";
import { Button, OptionNumber, Page } from "../ui.tsx";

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

  if (!quiz) return <Page title="Edit quiz">{status.error ?? "Loading…"}</Page>;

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

  return (
    <Page title={isNew ? "New quiz" : "Edit quiz"}>
      <label className="mb-6 block">
        Title
        <input className="field mt-1" maxLength={100} value={quiz.title} onChange={(e) => setQuiz({ ...quiz, title: e.target.value })} />
      </label>

      <ol className="space-y-6">
        {quiz.questions.map((question, qi) => (
          <li key={qi} className="space-y-3 rounded-md border border-gold/30 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <b className="flex-1">Question {qi + 1}</b>
              <Button aria-label="Move up" disabled={qi === 0} onClick={() => setQuestions(move(quiz.questions, qi, qi - 1))}>↑</Button>
              <Button aria-label="Move down" disabled={qi === quiz.questions.length - 1} onClick={() => setQuestions(move(quiz.questions, qi, qi + 1))}>↓</Button>
              <Button disabled={quiz.questions.length >= 100} onClick={() => setQuestions(quiz.questions.toSpliced(qi + 1, 0, structuredClone(question)))}>Duplicate</Button>
              <Button disabled={quiz.questions.length <= 1} onClick={() => setQuestions(quiz.questions.toSpliced(qi, 1))}>Delete</Button>
            </div>
            <textarea className="field" rows={2} maxLength={300} placeholder="Question" value={question.text} onChange={(e) => setQuestion(qi, { ...question, text: e.target.value })} />
            <ol className="space-y-2">
              {question.options.map((option, oi) => {
                const setOption = (next: Option) => setQuestion(qi, { ...question, options: question.options.map((o, i) => (i === oi ? next : o)) });
                return (
                  <li
                    key={oi}
                    className="flex items-center gap-2"
                    onDragOver={(e) => drag?.qi === qi && e.preventDefault()}
                    onDrop={() => {
                      if (drag?.qi === qi) setQuestion(qi, { ...question, options: move(question.options, drag.oi, oi) });
                      setDrag(null);
                    }}
                  >
                    <span
                      draggable
                      onDragStart={() => setDrag({ qi, oi })}
                      onDragEnd={() => setDrag(null)}
                      aria-label={`Reorder option ${oi + 1}`}
                      className="cursor-grab select-none px-1 text-gold/60"
                    >
                      ⠿
                    </span>
                    <OptionNumber i={oi} />
                    <input className="field min-w-0 flex-1" maxLength={100} placeholder={`Option ${oi + 1}`} value={option.text} onChange={(e) => setOption({ ...option, text: e.target.value })} />
                    <input
                      className="field w-24 text-right"
                      type="number"
                      step={1}
                      min={-1000}
                      max={1000}
                      aria-label={`Points for option ${oi + 1}`}
                      value={option.points}
                      onChange={(e) => setOption({ ...option, points: Number(e.target.value) })}
                    />
                    <Button aria-label={`Remove option ${oi + 1}`} disabled={question.options.length <= 2} onClick={() => setQuestion(qi, { ...question, options: question.options.toSpliced(oi, 1) })}>
                      ✕
                    </Button>
                  </li>
                );
              })}
            </ol>
            <Button disabled={question.options.length >= 16} onClick={() => setQuestion(qi, { ...question, options: [...question.options, { text: "", points: 0 }] })}>
              Add option
            </Button>
          </li>
        ))}
      </ol>

      <div className="sticky bottom-0 mt-6 flex flex-wrap items-center gap-3 bg-ground py-3">
        <Button disabled={quiz.questions.length >= 100} onClick={() => setQuestions([...quiz.questions, blankQuestion()])}>
          Add question
        </Button>
        <Button primary onClick={save}>
          Save
        </Button>
        {status.saved && <span>Saved.</span>}
      </div>
      {status.error && (
        <div className="mt-2 text-bad" role="alert">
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
