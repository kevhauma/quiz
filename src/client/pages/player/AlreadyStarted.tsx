import { Sign } from "../../ui.tsx";

export const AlreadyStarted = ({ title }: { title: string }) => (
  <>
    <Sign>
      <h2>{title}</h2>
    </Sign>
    <p className="note">This game has already started, so you can't join it any more.</p>
  </>
);
