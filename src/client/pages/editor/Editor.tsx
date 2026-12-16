// Quiz editor: title, and per question its text and 2–16 options (text + points), ↑/↓, duplicate, delete. One Save.
import { Fragment, useEffect, useId, useState } from "react";
import { api, navigate, useUnsavedChanges, type ApiError } from "../../lib.ts";
import { DEFAULT_SETTINGS, type Question, type Quiz } from "../../../shared/protocol.ts";
import { Button, Icon, Page } from "../../ui.tsx";
import { QuestionCard } from "./QuestionCard.tsx";
import { Checkpoint } from "./Checkpoint.tsx";
import { PoolPicker } from "./PoolPicker.tsx";
import { QuizSettings } from "./QuizSettings.tsx";
import { SaveErrors } from "./SaveErrors.tsx";
import { fieldIssues, Issues, jumpToFirstIssue, openIssues } from "./issues.tsx";
import { blankQuestion, move } from "./helpers.ts";

export default function Editor({ id }: { id: string }) {
  const isNew = id === "new";
  const [quiz, setQuiz] = useState<Quiz | null>(isNew ? { title: "", settings: DEFAULT_SETTINGS, questions: [blankQuestion()] } : null);
  // A new quiz's first save reopens the editor at its id; the history entry carries "saved" across.
  // submitted: the quiz as sent, so an issue clears once its field changes.
  const [status, setStatus] = useState<{ error?: string; issues?: ApiError["issues"]; submitted?: Quiz; saved?: boolean }>(() => (history.state?.saved ? { saved: true } : {}));
  // Save is off while a request runs, so a double click can't create the new quiz twice.
  const [saving, setSaving] = useState(false);
  // The quiz as last loaded or saved, as JSON; any difference is unsaved.
  const [saved, setSaved] = useState(() => JSON.stringify(quiz));
  const dirty = quiz !== null && JSON.stringify(quiz) !== saved;
  useUnsavedChanges(dirty);
  const titleId = useId();

  useEffect(() => {
    if (status.issues?.length) jumpToFirstIssue();
  }, [status]);

  useEffect(() => {
    if (isNew) return;
    const load = (loaded: Quiz) => {
      const json = JSON.stringify(loaded);
      setSaved(json);
      setQuiz(loaded);
    };
    api<Quiz>(`/api/quizzes/${id}`).then(load, (e: ApiError) => setStatus({ error: e.message }));
  }, [id, isNew]);

  if (!quiz)
    return (
      <Page title="Edit quiz">
        <p className={status.error ? "wk-err" : "wk-note"}>{status.error ?? "Loading…"}</p>
      </Page>
    );

  const setQuestions = (questions: Question[]) => setQuiz({ ...quiz, questions });
  const setQuestion = (qi: number, question: Question) => setQuestions(quiz.questions.map((q, i) => (i === qi ? question : q)));
  // From the latest quiz: picks resolve after the render that started them.
  const appendQuestion = (question: Question) => setQuiz((current) => current && current.questions.length < 100 ? { ...current, questions: [...current.questions, question] } : current);

  const issues = openIssues(status.issues ?? [], status.submitted, quiz);
  const title = fieldIssues(issues, "title", titleId);
  // A failure with field issues goes once they're all fixed; one without (a server or network error) stays until the next save.
  const showErrors = issues.length > 0 || !status.issues?.length;

  const save = async () => {
    setStatus({});
    setSaving(true);
    const sent = JSON.stringify(quiz);
    try {
      if (isNew) {
        const { id: created } = await api<{ id: number }>("/api/quizzes", { method: "POST", body: quiz });
        navigate(`/quizzes/${created}`, true, { saved: true });
      } else await api(`/api/quizzes/${id}`, { method: "PUT", body: quiz });
      setSaved(sent);
      setStatus({ saved: true });
    } catch (e) {
      const err = e as ApiError;
      setStatus({ error: err.message, issues: err.issues, submitted: quiz });
    } finally {
      setSaving(false);
    }
  };

  // The editor previews the stage: the title sits in the hanging sign, each question in a sign face, each option is
  // its answer sign (lit while you edit it), and its points are the seal it gets at the reveal.
  return (
    <Issues value={issues}>
      <Page
        title={isNew ? "New quiz" : "Edit quiz"}
        sign={
          // A one-row textarea so a long title wraps in the sign; line breaks are kept out.
          <textarea
            className="wk-title-in"
            rows={1}
            aria-label="Quiz title"
            placeholder="Quiz title"
            {...title.field}
            maxLength={100}
            value={quiz.title}
            onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
            onChange={(e) => setQuiz({ ...quiz, title: e.target.value.replace(/\s*\n\s*/g, " ") })}
          />
        }
      >
        {title.messages}
        <QuizSettings settings={quiz.settings} onChange={(settings) => setQuiz({ ...quiz, settings })} />
        <ol className="wk-qs">
          {quiz.questions.map((question, qi) => (
            <Fragment key={qi}>
              <QuestionCard
                question={question}
                index={qi}
                total={quiz.questions.length}
                defaultTimer={quiz.settings.timer}
                onChange={(next) => setQuestion(qi, next)}
                onMoveUp={() => setQuestions(move(quiz.questions, qi, qi - 1))}
                onMoveDown={() => setQuestions(move(quiz.questions, qi, qi + 1))}
                onDuplicate={() => setQuestions(quiz.questions.toSpliced(qi + 1, 0, structuredClone(question)))}
                onDelete={() => setQuestions(quiz.questions.toSpliced(qi, 1))}
              />
              {/* Never after the last question: the podium follows it. */}
              {qi < quiz.questions.length - 1 && (
                <Checkpoint on={!!question.standingsAfter} after={qi + 1} onChange={(on) => setQuestion(qi, { ...question, standingsAfter: on || undefined })} />
              )}
            </Fragment>
          ))}
        </ol>

        {/* The host bar from the TV, docked to the bottom while you scroll. */}
        <div className="wk-dock">
          {status.error && showErrors && <SaveErrors error={status.error} issues={issues} />}
          <span className="ttl">{quiz.title}</span>
          {status.saved && <span className="ok">Saved.</span>}
          <Button disabled={quiz.questions.length >= 100} onClick={() => setQuestions([...quiz.questions, blankQuestion()])}>
            {Icon.plus} Add question
          </Button>
          <PoolPicker full={quiz.questions.length >= 100} onAdd={appendQuestion} />
          <Button primary disabled={saving} onClick={save}>
            Save
          </Button>
        </div>
      </Page>
    </Issues>
  );
}
