import { useState } from "react";
import { api, navigate, type ApiError } from "../../lib.ts";
import { Button, Link, Page } from "../../ui.tsx";
import { useMe } from "./useMe.ts";

export const Account = () => {
  const me = useMe();
  const [error, setError] = useState<string | null>(null);
  const fail = (e: ApiError) => setError(e.message);
  if (me === null)
    return (
      <Page title="Account">
        <div className="wk-panel">
          <a className="wk-btn go" href="/auth/discord">Log in with Discord</a>
        </div>
      </Page>
    );
  return (
    <Page title="Account">
      <div className="wk-panel">
        <p className="mb-4">Signed in with Discord as {me?.name}.</p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => api("/auth/logout", { method: "POST" }).then(() => navigate("/"), fail)}>Log out</Button>
          <Button
            onClick={() => {
              if (confirm("Delete your account and all your quizzes? Questions approved for the pool stay, without your name. This can't be undone.")) api("/api/account", { method: "DELETE" }).then(() => navigate("/"), fail);
            }}
          >
            Delete account
          </Button>
        </div>
        {error && (
          <p className="wk-err mt-4" role="alert">
            {error}
          </p>
        )}
        <p className="mt-6">
          {me?.admin && (
            <>
              <Link to="/admin">Users</Link> · <Link to="/admin/pool">Pool review</Link> ·{" "}
            </>
          )}
          <Link to="/privacy">What we store</Link>
        </p>
      </div>
    </Page>
  );
};
