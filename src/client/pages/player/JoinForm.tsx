import { useState } from "react";
import type { ClientMessage, View } from "../../../shared/protocol.ts";
import { Mirror, Sign } from "../../ui.tsx";

export const JoinForm = ({ view, send, error }: { view: View; send: (m: ClientMessage) => void; error: string | null }) => {
  const [nickname, setNickname] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const taken = new Set(view.players.map((p) => p.avatar));
  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        if (avatar) send({ type: "join", nickname, avatar });
      }}
    >
      <Sign>
        <h2>{view.title}</h2>
      </Sign>
      <label className="mq-label">
        Nickname
        <input className="mq-input" value={nickname} maxLength={20} required autoFocus onChange={(event) => setNickname(event.target.value)} />
      </label>
      <fieldset className="m-0 border-0 p-0">
        <legend className="mq-label mb-[3cqw]">Avatar</legend>
        <div className="mq-avatars">
          {view.avatars.map((file) => (
            <button
              key={file}
              type="button"
              disabled={taken.has(file)}
              aria-pressed={avatar === file}
              aria-label={`Avatar ${file.replace(/\.\w+$/, "")}${taken.has(file) ? " (taken)" : ""}`}
              onClick={() => setAvatar(file)}
            >
              <Mirror file={file} />
            </button>
          ))}
        </div>
      </fieldset>
      {error && <p className="mq-err" role="alert">{error}</p>}
      <button className="mq-go" type="submit" disabled={!avatar || !nickname.trim()}>
        Join
      </button>
    </form>
  );
};
