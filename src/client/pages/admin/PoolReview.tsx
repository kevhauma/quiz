// Super admin: the pool's review queue (edit, approve, reject with a reason) and every approved question, deletable.
import { useEffect, useState } from "react";
import { api, type ApiError } from "../../lib.ts";
import { Button, Link, Page } from "../../ui.tsx";
import type { PoolQuestion } from "../../../shared/protocol.ts";
import { QuestionFields } from "../editor/QuestionFields.tsx";
import { answerScore, answerSeal } from "../pool/AnswerSeal.tsx";
import { SaveErrors } from "../editor/SaveErrors.tsx";
import { Issues, jumpToFirstIssue, openIssues } from "../editor/issues.tsx";
import { credit, PoolBrowser, type PoolEntry } from "../pool/PoolBrowser.tsx";
import { TagsField } from "../pool/TagsField.tsx";

const asFirstQuestion = (issues: ApiError["issues"]) => issues.map((issue) => ({ ...issue, path: `questions.0.${issue.path}` }));

const Pending = ({ entry, suggestions, onDone }: { entry: PoolEntry; suggestions: string[]; onDone: () => void }) => {
  const [question, setQuestion] = useState<PoolQuestion>(entry.question);
  const [tags, setTags] = useState(entry.tags);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  // submitted: what was sent, in the editor's shape (as the first question), so an issue clears once its field changes.
  const [status, setStatus] = useState<{ error: string; issues: ApiError["issues"]; submitted: unknown } | null>(null);
  const form = { questions: [{ ...question, tags }] };
  const issues = openIssues(status?.issues ?? [], status?.submitted, form);
  // A failure with field issues goes once they're all fixed; one without (a server or network error) stays until the next send.
  const showErrors = issues.length > 0 || !status?.issues.length;

  useEffect(() => {
    if (status?.issues.length) jumpToFirstIssue();
  }, [status]);

  const send = async (path: string, init: { method: string; body?: unknown }) => {
    setStatus(null);
    setBusy(true);
    try {
      await api(`/api/admin/pool/${entry.id}${path}`, init);
      onDone();
    } catch (e) {
      const err = e as ApiError;
      const issues = asFirstQuestion(err.issues);
      setStatus({ error: err.message, issues, submitted: form });
      setBusy(false);
    }
  };

  return (
    <Issues value={issues}>
      <li className="wk-q">
        <div className="wk-q-hd">
          <h2 className="wk-plq">{credit(entry)}</h2>
        </div>
        <QuestionFields question={question} index={0} newOption={{ text: "" }} seal={answerSeal} score={answerScore} onChange={setQuestion} />
        <TagsField tags={tags} suggestions={suggestions} onChange={setTags} />
        {status && showErrors && <SaveErrors error={status.error} issues={issues} />}
        <div className="wk-actions">
          <Button primary disabled={busy} onClick={() => send("/approve", { method: "POST", body: { ...question, tags } })}>Approve</Button>
          <input className="wk-in grow" maxLength={300} placeholder="Reason for rejecting" aria-label="Reason for rejecting" value={reason} onChange={(e) => setReason(e.target.value)} />
          <Button disabled={busy || !reason.trim()} onClick={() => send("/reject", { method: "POST", body: { reason } })}>Reject</Button>
          <Button disabled={busy} onClick={() => confirm("Delete this submission?") && send("", { method: "DELETE" })}>Delete</Button>
        </div>
      </li>
    </Issues>
  );
};

export default function PoolReview() {
  const [pending, setPending] = useState<PoolEntry[] | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const fail = (e: ApiError) => setError(e.message);

  useEffect(() => {
    void api<PoolEntry[]>("/api/admin/pool").then(setPending, fail);
    void api<string[]>("/api/pool/tags").then(setSuggestions, () => {});
  }, [reload]);

  const refresh = () => setReload((n) => n + 1);
  const remove = (entry: PoolEntry) => {
    if (confirm("Delete this question from the pool? Copies in quizzes stay.")) api(`/api/admin/pool/${entry.id}`, { method: "DELETE" }).then(refresh, fail);
  };

  return (
    <Page title="Pool review">
      <p className="wk-note">
        <Link to="/admin">All users</Link>
      </p>
      {error && <p className="wk-err" role="alert">{error}</p>}
      {pending?.length === 0 && <p className="wk-note">Nothing waiting for review.</p>}
      {pending && pending.length > 0 && (
        <ol className="wk-qs">
          {pending.map((entry) => (
            <Pending key={entry.id} entry={entry} suggestions={suggestions} onDone={refresh} />
          ))}
        </ol>
      )}
      <div className="wk-panel space-y-3">
        <h2 className="font-slab text-xl">In the pool</h2>
        <PoolBrowser reload={reload} action={(entry) => <Button onClick={() => remove(entry)}>Delete</Button>} />
      </div>
    </Page>
  );
}
