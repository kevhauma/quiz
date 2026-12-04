import { Page } from "../../ui.tsx";

export const Privacy = () => {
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
};
