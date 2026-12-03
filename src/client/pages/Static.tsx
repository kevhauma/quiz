// Landing, Account and Privacy: the small pages.
import { useEffect, useState } from "react";
import { api, navigate } from "../lib.ts";
import { Button, HangingSign, Link, Page, Stage } from "../ui.tsx";

const useMe = () => {
  const [me, setMe] = useState<{ name: string } | null | undefined>(undefined);
  useEffect(() => void api<{ name: string }>("/api/me").then(setMe, () => setMe(null)), []);
  return me;
};

export function Landing() {
  const me = useMe();
  const [code, setCode] = useState("");
  return (
    <Stage nav={false} className="wk-home">
      <HangingSign>
        <h1>Quiz</h1>
      </HangingSign>
      {/* The box office: an admit-one ticket you write the room code on. */}
      <form
        className="wk-ticket"
        onSubmit={(event) => {
          event.preventDefault();
          navigate(`/join/${code.trim().toUpperCase()}`);
        }}
      >
        <label htmlFor="code">Join a game</label>
        <div className="wk-row">
          <input id="code" className="wk-code" value={code} maxLength={6} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="CODE" onChange={(e) => setCode(e.target.value)} />
          <Button primary className="ink" type="submit" disabled={code.trim().length !== 6}>
            Join
          </Button>
        </div>
      </form>
      <section className="wk-host" aria-label="Host">
        {me === undefined ? null : me ? (
          <>
            <p>Signed in as {me.name}.</p>
            <Link to="/quizzes" className="wk-btn">
              My quizzes
            </Link>
          </>
        ) : (
          <>
            <p>Make and host quizzes</p>
            <a className="wk-btn" href="/auth/discord">
              Log in with Discord
            </a>
          </>
        )}
      </section>
    </Stage>
  );
}

export function Account() {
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
}

export function Privacy() {
  return (
    <Page title="Privacy">
      <div className="wk-panel space-y-3">
        <p>If you log in to host quizzes, this server stores your Discord user ID, your Discord display name, and the quizzes you make. It also stores a session so you stay logged in, in a cookie that only this site can read.</p>
        <p>Players don't need an account. A nickname and avatar exist only while a game runs and are deleted when the room ends. Your phone keeps a small token so it can get back into your seat if you reload.</p>
        <p>There is no analytics and no tracking.</p>
        <p>To delete everything about you, go to Account and choose Delete account. Your quizzes and sessions are removed straight away.</p>
      </div>
    </Page>
  );
}
