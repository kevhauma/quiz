import { useId, useState } from "react";
import { MAX_TAGS } from "../../../shared/protocol.ts";
import { Button, Icon } from "../../ui.tsx";
import { useIssues } from "../editor/issues.tsx";

// Up to five lowercase tags. Suggests the pool's existing tags, so "geo" and "geography" don't split the pool.
export const TagsField = ({ tags, suggestions, onChange }: { tags: string[]; suggestions: string[]; onChange: (tags: string[]) => void }) => {
  const listId = useId();
  const [draft, setDraft] = useState("");
  // The pool's issues read as the editor's first question's.
  const issues = useIssues("questions.0.tags");
  const tag = draft.trim().toLowerCase();
  const canAdd = tag !== "" && !tags.includes(tag) && tags.length < MAX_TAGS;
  const add = () => {
    if (!canAdd) return;
    onChange([...tags, tag]);
    setDraft("");
  };
  return (
    <>
      <div className="wk-fields wk-tags" role="group" aria-label="Tags" {...issues.field}>
        <span className="wk-field">Tags</span>
        {tags.map((t) => (
          <span key={t} className="wk-tag">
            {t}
            <Button icon aria-label={`Remove tag ${t}`} onClick={() => onChange(tags.filter((other) => other !== t))}>{Icon.close}</Button>
          </span>
        ))}
        {tags.length < MAX_TAGS && (
          <>
            <input
              className="wk-in"
              list={listId}
              maxLength={30}
              placeholder="geography"
              aria-label="New tag"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== ",") return;
                e.preventDefault();
                add();
              }}
            />
            <datalist id={listId}>
              {suggestions.filter((s) => !tags.includes(s)).map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
            <Button disabled={!canAdd} onClick={add}>Add tag</Button>
          </>
        )}
      </div>
      {issues.messages}
    </>
  );
};
