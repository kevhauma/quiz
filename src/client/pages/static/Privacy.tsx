import { Page } from "../../ui.tsx";

export const Privacy = () => {
  return (
    <Page title="Privacy">
      <div className="wk-panel space-y-3">
        <p>If you log in to host quizzes, this server stores your Discord user ID, your Discord display name, the quizzes you make with the pictures you upload for them, and the final scores of games you host. It also stores a session so you stay logged in, in a cookie that only this site can read.</p>
        <p>Players don't need an account. A nickname and avatar exist only while a game runs and are deleted when the room ends. Your phone keeps a small token so it can get back into your seat if you reload.</p>
        <p>A question can also show a picture from a link to another site. Then every screen in the game loads that picture from that site, which sees their IP address.</p>
        <p>Questions you send to the question pool are reviewed by the person who runs this server. Once approved, any quizmaster can copy them into their quizzes, and the pool shows your display name with them.</p>
        <p>The person who runs this server can see the list of accounts and the quizzes each one made.</p>
        <p>There is no analytics and no tracking.</p>
        <p>To delete everything about you, go to Account and choose Delete account. Your quizzes, pictures, past games, sessions and pool questions not yet approved are removed straight away. Pool questions already approved stay in the pool, with their pictures, without your name.</p>
      </div>
    </Page>
  );
};
