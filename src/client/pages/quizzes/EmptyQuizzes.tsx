import { Bulbs, Icon, Link } from "../../ui.tsx";

export const EmptyQuizzes = () => (
  <div className="mq-frame wk-show wk-none">
    <Bulbs />
    <div className="in">
      <p>No quizzes yet. Make your first one.</p>
      <Link to="/quizzes/new" className="wk-btn go">{Icon.plus} New quiz</Link>
    </div>
  </div>
);
