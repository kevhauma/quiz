import type { ApiError } from "../../lib.ts";
import { describe } from "./helpers.ts";

export const SaveErrors = ({ error, issues }: { error: string; issues?: ApiError["issues"] }) => (
  <div className="wk-err" role="alert">
    <p>{error}</p>
    <ul className="list-disc pl-5">
      {issues?.map((issue, i) => (
        <li key={i}>
          {describe(issue.path)}: {issue.message}
        </li>
      ))}
    </ul>
  </div>
);
