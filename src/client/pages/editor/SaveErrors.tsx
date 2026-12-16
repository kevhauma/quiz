import { describe } from "./helpers.ts";
import { anchorOf, jumpToFirstIssue, type Issue } from "./issues.tsx";

// The save banner, over the Save button: the error, how many fields still need fixing (a click goes to the first),
// and any issue no field shows.
export const SaveErrors = ({ error, issues }: { error: string; issues: Issue[] }) => {
  const unplaced = issues.filter((issue) => anchorOf(issue.path) === null);
  const placed = issues.length - unplaced.length;
  return (
    <div className="wk-err wk-save-err" role="alert">
      {placed > 0 ? (
        <button type="button" onClick={jumpToFirstIssue}>
          {error} <span className="n">{placed === 1 ? "Show the problem" : `Show ${placed} problems`}</span>
        </button>
      ) : (
        <p>{error}</p>
      )}
      {unplaced.length > 0 && (
        <ul className="list-disc pl-5">
          {unplaced.map((issue, i) => (
            <li key={i}>
              {describe(issue.path)}: {issue.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
