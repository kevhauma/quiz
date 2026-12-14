import type { ReactNode } from "react";
import { Avatar } from "../../ui.tsx";

export type PastGame = {
  id: number;
  playedAt: number;
  title: string;
  standings: { rank: number; nickname: string; avatar: string; score: number }[];
};

// Past games for one quiz. Titles come from the snapshot taken when each game was played, so editing the quiz
// later never rewrites its history.
// credit: shown under each game (the quick quiz's question source).
export const QuizHistory = ({ games, credit }: { games: PastGame[]; credit?: ReactNode }) =>
  games.length === 0 ? (
    <p className="wk-meta">No games played yet.</p>
  ) : (
    <ul className="mq-history">
      {games.map((game) => (
        <li key={game.id}>
          <p className="wk-meta">
            {game.title} · {new Date(game.playedAt).toLocaleDateString()}
          </p>
          {credit}
          <ol className="mq-history-rows">
            {game.standings.map((row) => (
              <li key={`${row.rank}-${row.nickname}`}>
                <span className="rk">{row.rank}</span>
                <Avatar file={row.avatar} />
                <span className="nm">{row.nickname}</span>
                <span className="count">{row.score}</span>
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ul>
  );
