import { useState } from "react";
import { navigate } from "../../lib.ts";
import { Button, HangingSign, Stage } from "../../ui.tsx";
import { HostPanel } from "./HostPanel.tsx";
import { useMe } from "./useMe.ts";

export const Landing = () => {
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
        <HostPanel me={me} />
      </section>
    </Stage>
  );
};
