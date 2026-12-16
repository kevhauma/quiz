// The question pool: submit a question for review, and follow your submissions (plan: documentation/public-pool).
import { useEffect, useState } from "react";
import { api, type ApiError } from "../../lib.ts";
import { Button, Link, Page } from "../../ui.tsx";
import type { PoolQuestion } from "../../../shared/protocol.ts";
import { QuestionFields } from "../editor/QuestionFields.tsx";
import { answerScore, answerSeal, blankPoolQuestion } from "./AnswerSeal.tsx";
import { SaveErrors } from "../editor/SaveErrors.tsx";
import { Issues, jumpToFirstIssue, openIssues } from "../editor/issues.tsx";
import { LoggedOut } from "../quizzes/LoggedOut.tsx";
import { PoolItem, type PoolEntry } from "./PoolBrowser.tsx";
import { TagsField } from "./TagsField.tsx";

const STATUS = { pending: "Waiting for review", approved: "In the pool", rejected: "Rejected" };

// The server's paths ("options.0.text") read as the editor's first question ("questions.0.options.0.text").
const asFirstQuestion = (issues: ApiError["issues"]) => issues.map((issue) => ({ ...issue, path: `questions.0.${issue.path}` }));

export default function Pool() {
  const [question, setQuestion] = useState<PoolQuestion>(blankPoolQuestion);
  const [tags, setTags] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [mine, setMine] = useState<PoolEntry[] | null>(null);
  // submitted: what was sent, in the editor's shape (as the first question), so an issue clears once its field changes.
  const [status, setStatus] = useState<{ error?: string; issues?: ApiError["issues"]; submitted?: unknown; sent?: boolean }>({});
  const [sending, setSending] = useState(false);
  const [loggedOut, setLoggedOut] = useState(false);

  const load = () => api<PoolEntry[]>("/api/pool/mine").then(setMine, (e: ApiError) => (e.status === 401 ? setLoggedOut(true) : setStatus({ error: e.message })));
  useEffect(() => {
    void load();
    void api<string[]>("/api/pool/tags").then(setSuggestions, () => {});
  }, []);

  useEffect(() => {
    if (status.issues?.length) jumpToFirstIssue();
  }, [status]);

  const form = { questions: [{ ...question, tags }] };
  const issues = openIssues(status.issues ?? [], status.submitted, form);
  // A failure with field issues goes once they're all fixed; one without (a server or network error) stays until the next send.
  const showErrors = issues.length > 0 || !status.issues?.length;

  const submit = async () => {
    setStatus({});
    setSending(true);
    try {
      await api("/api/pool", { method: "POST", body: { ...question, tags } });
      setQuestion(blankPoolQuestion());
      setTags([]);
      setStatus({ sent: true });
      void load();
    } catch (e) {
      const err = e as ApiError;
      const issues = asFirstQuestion(err.issues);
      setStatus({ error: err.message, issues, submitted: form });
    } finally {
      setSending(false);
    }
  };

  const dismiss = (entry: PoolEntry) => api(`/api/pool/mine/${entry.id}`, { method: "DELETE" }).then(load, (e: ApiError) => setStatus({ error: e.message }));

  if (loggedOut) return <LoggedOut />;

  return (
    <Page title="Question pool">
      <p className="wk-note">
        Share a question with every quizmaster. Once it's approved, anyone can copy it into their quiz, credited to your name. You can't change or withdraw it after sending.{" "}
        <Link to="/quizzes">My quizzes</Link>
      </p>
      <Issues value={issues}>
        <div className="wk-q">
          <div className="wk-q-hd">
            <h2 className="wk-plq">Submit a question</h2>
          </div>
          <QuestionFields question={question} index={0} newOption={{ text: "" }} seal={answerSeal} score={answerScore} onChange={setQuestion} />
          <p className="wk-meta">Click an option's seal to mark it right (✓), partly right (½) or wrong (✗). A quiz that adds the question scores them 1000, 500 and 0.</p>
          <TagsField tags={tags} suggestions={suggestions} onChange={setTags} />
          {status.error && showErrors && <SaveErrors error={status.error} issues={issues} />}
          <div className="wk-actions">
            <Button primary disabled={sending} onClick={submit}>Send for review</Button>
            {status.sent && <span>Sent for review.</span>}
          </div>
        </div>
      </Issues>
      {mine && mine.length > 0 && (
        <div className="wk-panel space-y-3">
          <h2 className="font-slab text-xl">My submissions</h2>
          <ul className="wk-pool">
            {mine.map((entry) => (
              <PoolItem key={entry.id} entry={entry}>
                <p className="wk-pool-status" data-status={entry.status}>{STATUS[entry.status]}</p>
                {entry.status === "rejected" && (
                  <>
                    <p className="wk-pool-reason">{entry.reason}</p>
                    <Button onClick={() => dismiss(entry)}>Dismiss</Button>
                  </>
                )}
              </PoolItem>
            ))}
          </ul>
        </div>
      )}
    </Page>
  );
}
