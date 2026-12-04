import { api, navigate } from "../../lib.ts";
import { Button, Link, Page } from "../../ui.tsx";
import { useMe } from "./useMe.ts";

export const Account = () => {
  const me = useMe();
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
          <Button onClick={async () => (await api("/auth/logout", { method: "POST" }), navigate("/"))}>Log out</Button>
          <Button
            onClick={async () => {
              if (!confirm("Delete your account and all your quizzes? This can't be undone.")) return;
              await api("/api/account", { method: "DELETE" });
              navigate("/");
            }}
          >
            Delete account
          </Button>
        </div>
        <p className="mt-6">
          <Link to="/privacy">What we store</Link>
        </p>
      </div>
    </Page>
  );
};
