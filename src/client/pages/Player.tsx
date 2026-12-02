// A player's phone: join (nickname + avatar) → waiting → answer → reveal + scoreboard → podium.
import { useState } from "react";
import type { ClientMessage, View } from "../../shared/protocol.ts";
import { storage, useRoom } from "../lib.ts";
import { Avatar, Button, Centered, GoneScreen, OptionNumber, pointsLabel, Standings } from "../ui.tsx";

const JoinForm = ({ view, send, error }: { view: View; send: (m: ClientMessage) => void; error: string | null }) => {
  const [nickname, setNickname] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const taken = new Set(view.players.map((p) => p.avatar));
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (avatar) send({ type: "join", nickname, avatar });
      }}
    >
      <h1 className="text-xl font-bold">Join {view.title}</h1>
      <label className="block">
        Nickname
        <input
          className="mt-1 block w-full rounded border border-white/40 bg-transparent p-2"
          value={nickname}
          maxLength={20}
          required
          autoFocus
          onChange={(event) => setNickname(event.target.value)}
        />
      </label>
      <fieldset>
        <legend className="mb-2">Avatar</legend>
        <div className="grid grid-cols-4 gap-2">
          {view.avatars.map((file) => (
            <button
              key={file}
              type="button"
              disabled={taken.has(file)}
              aria-pressed={avatar === file}
              aria-label={`Avatar ${file}${taken.has(file) ? " (taken)" : ""}`}
              className={`rounded-full p-1 disabled:opacity-25 ${avatar === file ? "ring-4 ring-sky-400" : ""}`}
              onClick={() => setAvatar(file)}
            >
              <Avatar file={file} size={64} />
            </button>
          ))}
        </div>
      </fieldset>
      {error && <p className="text-amber-300">{error}</p>}
      <Button primary type="submit" disabled={!avatar || !nickname.trim()} className="w-full">
        Join
      </Button>
    </form>
  );
};

export default function Player({ code }: { code: string }) {
  const key = `quiz:device:${code}`;
  const { view, error, gone, send } = useRoom(
    () => ({ type: "hello", role: "player", code, deviceToken: storage.get(key) }),
    (deviceToken) => storage.set(key, deviceToken),
  );

  if (gone) return <GoneScreen gone={gone} />;
  if (!view) return <Centered>{error ?? "Connecting…"}</Centered>;

  const me = view.players.find((p) => p.id === view.you?.id);
  if (!me)
    return (
      <main className="mx-auto min-h-screen max-w-md bg-slate-950 p-4 text-white">
        {view.phase === "lobby" ? <JoinForm view={view} send={send} error={error} /> : <p>This game has already started, so you can't join it any more.</p>}
      </main>
    );

  const pick = view.you?.pick ?? null;
  const standing = view.you?.standing;
  return (
    <main className="mx-auto min-h-screen max-w-md space-y-4 bg-slate-950 p-4 text-white">
      <header className="flex items-center gap-3">
        <Avatar file={me.avatar} size={44} />
        <b className="flex-1">{me.nickname}</b>
        {standing && <span>{standing.score} pts</span>}
        {view.phase !== "lobby" && (
          <span className="text-sm opacity-70">
            {view.index + 1}/{view.total}
          </span>
        )}
      </header>

      {view.phase === "lobby" && <p>You're in. Waiting for the quizmaster to start.</p>}

      {view.phase === "question" && view.question && (
        <>
          <h1 className="text-xl font-bold">{view.question.text}</h1>
          <ol className="space-y-2">
            {view.question.options.map((text, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-pressed={pick === i}
                  className={`flex min-h-14 w-full items-center gap-3 rounded border-2 p-3 text-left text-lg ${pick === i ? "border-white bg-white/20" : "border-white/30"}`}
                  onClick={() => send({ type: "pick", option: i })}
                >
                  <OptionNumber i={i} />
                  <span className="flex-1">{text}</span>
                  {pick === i && <span aria-hidden>✓</span>}
                </button>
              </li>
            ))}
          </ol>
          <p className="text-center text-sm opacity-70">You can change your pick until the host closes the question.</p>
        </>
      )}

      {view.phase === "reveal" && view.reveal && (
        <>
          <p className="rounded border border-white/30 p-3 text-lg">
            {pick === null ? (
              "No answer this time: 0 points."
            ) : (
              <>
                You picked <OptionNumber i={pick} /> {view.question?.options[pick]}: <b>{pointsLabel(standing?.gain ?? 0)}</b>
              </>
            )}
          </p>
          <Standings rows={view.reveal.standings} highlight={me.id} />
        </>
      )}

      {view.phase === "podium" && view.podium && (
        <>
          <p className="text-xl font-bold">You finished #{standing?.rank}</p>
          <Standings rows={view.podium} highlight={me.id} showGain={false} />
        </>
      )}
    </main>
  );
}
