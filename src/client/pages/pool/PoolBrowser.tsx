import { useEffect, useState, type ReactNode } from "react";
import { api, type ApiError } from "../../lib.ts";
import type { PoolQuestion } from "../../../shared/protocol.ts";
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

export const credit = (entry: PoolEntry) => `by ${entry.submitter ?? "deleted user"}`;

// One pool question, read-only: its text, picture, options with points, tags, and whatever `children` adds.
export const PoolItem = ({ entry, children }: { entry: PoolEntry; children?: ReactNode }) => (
  <li className="wk-pool-item">
    <p>{entry.question.text}</p>
    {entry.question.image && <img className="my-2 max-h-32" src={entry.question.image.small ?? entry.question.image.src} alt="" />}
    <ul className="wk-meta">
      {entry.question.options.map((option, i) => (
        <li key={i}>
          {option.text} ({answerLabel(option)})
        </li>
      ))}
    </ul>
    <p className="wk-meta">
      {[credit(entry), ...entry.tags].join(" · ")}
    </p>
    {children}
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
