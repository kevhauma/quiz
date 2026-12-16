import { useEffect, useState, type ReactNode } from "react";
import { api, type ApiError } from "../../lib.ts";
import type { PoolQuestion } from "../../../shared/protocol.ts";
import { Icon } from "../../ui.tsx";
import { answerLabel } from "./AnswerSeal.tsx";

export type PoolEntry = {
  id: number;
  question: PoolQuestion;
  tags: string[];
  // null once the submitter's account is deleted.
  submitter: string | null;
  status: "pending" | "approved" | "rejected";
  reason: string | null;
  createdAt: number;
};

export const STATUS = { pending: "Waiting for review", approved: "In the pool", rejected: "Rejected" };

export const credit = (entry: PoolEntry) => `by ${entry.submitter ?? "deleted user"}`;

// One pool question, read-only: its picture, text, options marked right / partly right / wrong, credit and tags, and
// `children` (a status or an action) on the side.
export const PoolItem = ({ entry, children }: { entry: PoolEntry; children?: ReactNode }) => (
  <li className="wk-pool-item">
    {entry.question.image && <img className="wk-pool-pic" src={entry.question.image.small ?? entry.question.image.src} alt="" />}
    <div className="wk-pool-body">
      <p className="wk-pool-q">{entry.question.text}</p>
      <ul className="wk-pool-opts">
        {entry.question.options.map((option, i) => (
          <li key={i} data-answer={option.answer ?? "wrong"} title={answerLabel(option)}>
            <span className="mark">{option.answer === "right" ? Icon.check : option.answer === "partial" ? "½" : null}</span>
            {option.text}
            <span className="sr-only"> ({answerLabel(option)})</span>
          </li>
        ))}
      </ul>
      <p className="wk-pool-by">
        {credit(entry)}
        {entry.tags.map((tag) => (
          <span key={tag} className="wk-pool-tag">{tag}</span>
        ))}
      </p>
    </div>
    {children && <div className="wk-pool-side">{children}</div>}
  </li>
);

// The approved questions, newest first: a search over question and option text, and a tag filter. `action` renders
// each entry's controls; bump `reload` to fetch again.
export const PoolBrowser = ({ action, reload = 0 }: { action: (entry: PoolEntry) => ReactNode; reload?: number }) => {
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [entries, setEntries] = useState<PoolEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => void api<string[]>("/api/pool/tags").then(setTags, () => {}), [reload]);

  // Waits for a pause in typing; a reply to an older search never overwrites a newer one.
  useEffect(() => {
    let current = true;
    const params = new URLSearchParams({ q, tag });
    const timer = setTimeout(
      () => api<PoolEntry[]>(`/api/pool?${params}`).then((list) => current && (setEntries(list), setError(null)), (e: ApiError) => current && setError(e.message)),
      250,
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [q, tag, reload]);

  return (
    <div className="grid gap-3">
      <div className="wk-fields">
        <input className="wk-in grow" type="search" placeholder="Search questions and options" aria-label="Search the pool" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="wk-in" aria-label="Tag" value={tag} onChange={(e) => setTag(e.target.value)}>
          <option value="">All tags</option>
          {tags.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
      {error && <p className="wk-err" role="alert">{error}</p>}
      {entries?.length === 0 && <p className="wk-meta">No questions found.</p>}
      <ul className="wk-pool">
        {entries?.map((entry) => (
          <PoolItem key={entry.id} entry={entry}>
            {action(entry)}
          </PoolItem>
        ))}
      </ul>
    </div>
  );
};
