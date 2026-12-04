import { Page } from "../../ui.tsx";

export const LoggedOut = () => (
  <Page title="My quizzes">
    <div className="wk-panel wk-center">
      <p>Log in to make and host quizzes.</p>
      <a className="wk-btn go" href="/auth/discord">Log in with Discord</a>
    </div>
  </Page>
);
