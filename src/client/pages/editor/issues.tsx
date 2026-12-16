// Save errors shown at their fields. A server issue's path ("questions.1.options.0.text") maps to the field that
// shows it, its anchor ("questions.1.options.0"); issues no field shows stay in the save banner.
import { createContext, useContext, useId } from "react";
import type { ApiError } from "../../lib.ts";

export type Issue = ApiError["issues"][number];

// A question's leftovers (its type, reveal, shuffle, votes) fall back to the question itself.
const ANCHOR = /^(title|settings\.timer|settings\.reactions|questions\.\d+(?:\.(?:options\.\d+|options|prizes|penalty|text|timer|image|tags))?)(?:\.|$)/;

export const anchorOf = (path: string) => {
  const match = ANCHOR.exec(path);
  return match ? match[1] : null;
};

const valueAt = (data: unknown, path: string) => path.split(".").reduce<unknown>((value, key) => (value as Record<string, unknown> | undefined)?.[key], data);

const unchangedAt = (sent: unknown, current: unknown, path: string) => {
  const before = valueAt(sent, path);
  const after = valueAt(current, path);
  return JSON.stringify(before) === JSON.stringify(after);
};

// An issue holds while its field still has the value that was sent: an edit there, or a move that shifts another
// question or option into its place, clears it.
export const openIssues = (issues: Issue[], sent: unknown, current: unknown) =>
  issues.filter((issue) => {
    const path = anchorOf(issue.path) ?? issue.path;
    return unchangedAt(sent, current, path);
  });

export const Issues = createContext<Issue[]>([]);

// The props that mark a field invalid and the messages to show under it; empty when the field has no issues.
export const fieldIssues = (issues: Issue[], anchor: string, id: string) => {
  const messages = issues.filter((issue) => anchorOf(issue.path) === anchor).map((issue) => issue.message);
  if (messages.length === 0) return { field: {}, messages: null };
  return {
    field: { "aria-invalid": true, "aria-describedby": id },
    messages: (
      <div id={id} className="wk-issue">
        {messages.map((message, i) => (
          <p key={i}>{message}</p>
        ))}
      </div>
    ),
  };
};

export const useIssues = (anchor: string) => {
  const issues = useContext(Issues);
  const id = useId();
  return fieldIssues(issues, anchor, id);
};

// Centred, so the sticky dock doesn't cover it; focusing afterwards must not scroll again.
export const jumpToFirstIssue = () => {
  const message = document.querySelector(".wk-issue");
  if (!message) return;
  message.scrollIntoView({ block: "center" });
  const field = document.querySelector<HTMLElement>(`[aria-describedby="${message.id}"]`);
  const input = field?.matches("input, textarea") ? field : field?.querySelector<HTMLElement>("input, textarea");
  input?.focus({ preventScroll: true });
};
