import { Page } from "../../ui.tsx";

export const Privacy = () => {
  return (
    <Page title="Privacy">
      <div className="wk-panel space-y-3">
        <p>If you log in to host quizzes, this server stores your Discord user ID, your Discord display name, the quizzes you make with the pictures you upload for them, and the final scores of games you host. It also stores a session so you stay logged in, in a cookie that only this site can read.</p>
        <p>Players don't need an account. A nickname and avatar exist only while a game runs and are deleted when the room ends. Your phone keeps a small token so it can get back into your seat if you reload.</p>
        <p>A question can also show a picture from a link to another site. Then every screen in the game loads that picture from that site, which sees their IP address.</p>
        <p>The person who runs this server can see the list of accounts and the quizzes each one made.</p>
        <p>There is no analytics and no tracking.</p>
        <p>To delete everything about you, go to Account and choose Delete account. Your quizzes, pictures, past games and sessions are removed straight away.</p>
      </div>
    </Page>
  );
};
