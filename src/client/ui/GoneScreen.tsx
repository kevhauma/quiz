import type { Gone } from "../lib.ts";
import { Link } from "./Link.tsx";
import { PhonePage } from "./PhonePage.tsx";
import { Sign } from "./Sign.tsx";

export const GoneScreen = ({ gone }: { gone: Gone }) => (
  <PhonePage>
    <Sign>
      <h2>Thanks for playing</h2>
    </Sign>
    <p className="note">{gone.reason}</p>
    {gone.nextCode && (
      <Link to={`/join/${gone.nextCode}`} className="mq-go">
        Join the new game
      </Link>
    )}
    <Link to="/" className="mq-go ghost">
      Join another game
    </Link>
  </PhonePage>
);
