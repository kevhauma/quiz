import { Link } from "../../ui.tsx";

export const HostPanel = ({ me }: { me: { name: string } | null | undefined }) => {
  if (me === undefined) return null;
  return me ? (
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
  );
};
