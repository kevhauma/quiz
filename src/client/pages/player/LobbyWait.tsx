import { Mirror } from "../../ui.tsx";

export const LobbyWait = ({ avatar }: { avatar: string }) => (
  <>
    <Mirror file={avatar} lit className="you-in" />
    <p className="big">You're in</p>
    <p className="note">Waiting for the quizmaster to start.</p>
  </>
);
