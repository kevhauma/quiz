// Landing, Account and Privacy: the small pages.
import { useEffect, useState } from "react";
import { api, navigate } from "../lib.ts";
import { Button, Link, Page } from "../ui.tsx";

const useMe = () => {
  const [me, setMe] = useState<{ name: string } | null | undefined>(undefined);
  useEffect(() => void api<{ name: string }>("/api/me").then(setMe, () => setMe(null)), []);
  return me;
};

export function Landing() {
  const me = useMe();
  const [code, setCode] = useState("");
  return (
    <main className="mx-auto max-w-md space-y-8 p-6">
      <h1 className="text-3xl font-bold">Quiz</h1>
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          navigate(`/join/${code.trim().toUpperCase()}`);
        }}
      >
        <label className="block text-lg font-semibold">
          Join a game
          <input
            className="mt-1 block w-full rounded border p-2 font-mono text-2xl uppercase tracking-widest"
            value={code}
            maxLength={6}
            autoComplete="off"
            placeholder="CODE"
            onChange={(e) => setCode(e.target.value)}
          />
        </label>
        <Button primary type="submit" disabled={code.trim().length !== 6}>
          Join
        </Button>
      </form>
      <section>
        {me === undefined ? null : me ? (
          <p>
            Signed in as {me.name}. <Link to="/quizzes">My quizzes</Link>
          </p>
        ) : (
          <a className="inline-block rounded bg-indigo-600 px-4 py-2 font-semibold text-white" href="/auth/discord">
            Log in with Discord
          </a>
        )}
      </section>
      <p className="text-sm">
        <Link to="/privacy">Privacy</Link>
      </p>
    </main>
  );
}

export function Account() {
  const me = useMe();
  if (me === null)
    return (
      <Page title="Account">
        <a className="underline" href="/auth/discord">Log in with Discord</a>
      </Page>
    );
  return (
    <Page title="Account">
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
    </Page>
  );
}

export function Privacy() {
  return (
    <Page title="Privacy">
      <div className="space-y-3">
        <p>If you log in to host quizzes, this server stores your Discord user ID, your Discord display name, and the quizzes you make. It also stores a session so you stay logged in, in a cookie that only this site can read.</p>
        <p>Players don't need an account. A nickname and avatar exist only while a game runs and are deleted when the room ends. Your phone keeps a small token so it can get back into your seat if you reload.</p>
        <p>There is no analytics and no tracking.</p>
        <p>To delete everything about you, go to Account and choose Delete account. Your quizzes and sessions are removed straight away.</p>
      </div>
    </Page>
  );
}
