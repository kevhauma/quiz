// Super admin: every account, searchable by name or Discord ID, each linking to its quizzes.
import { useEffect, useState } from "react";
import { api, type ApiError } from "../../lib.ts";
import { Link, Page } from "../../ui.tsx";

type UserRow = { id: number; name: string; discordId: string; createdAt: number; quizCount: number };

export default function Users() {
  const [q, setQ] = useState("");
  const [users, setUsers] = useState<UserRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Waits for a pause in typing; a reply to an older search never overwrites a newer one.
  useEffect(() => {
    let current = true;
    const timer = setTimeout(
      () => api<UserRow[]>(`/api/admin/users?${new URLSearchParams({ q })}`).then((list) => current && (setUsers(list), setError(null)), (e: ApiError) => current && setError(e.message)),
      250,
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [q]);

  return (
    <Page title="Users">
      <div className="wk-panel space-y-4">
        <Link to="/admin/pool">Pool review</Link>
        <input className="wk-in w-full" type="search" placeholder="Search by name or Discord ID" aria-label="Search users" value={q} onChange={(e) => setQ(e.target.value)} />
        {error && (
          <p className="wk-err" role="alert">
            {error}
          </p>
        )}
        {users?.length === 0 && <p className="wk-meta">No users found.</p>}
        <ul className="space-y-2">
          {users?.map((user) => (
            <li key={user.id}>
              <Link to={`/admin/users/${user.id}`}>{user.name}</Link>
              <p className="wk-meta">
                {user.discordId} · {user.quizCount} {user.quizCount === 1 ? "quiz" : "quizzes"} · joined {new Date(user.createdAt).toLocaleDateString()}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </Page>
  );
}
