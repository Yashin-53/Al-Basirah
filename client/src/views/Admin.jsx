import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, date } from '../api';
import { useFeedback } from '../main';

export default function Admin() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const { dialog, toast } = useFeedback();
  const load = () => {
    setError('');
    setLoading(true);
    return api('/admin').then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const act = async (url, method, title, message, successMessage) => {
    if (!await dialog({ title, message, confirmLabel: method === 'DELETE' ? 'Delete' : 'Continue' })) return;
    setError('');
    try {
      await api(url, method);
      toast(successMessage);
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  if (loading && !data) return <div className="skeleton skeleton-admin" aria-label="Loading admin data" />;
  if (!data) return <div className="empty-state"><h2>Unable to load admin data</h2><p className="error">{error}</p><button className="btn" onClick={load}>Try again</button></div>;
  const users = data.users.filter((u) => `${u.name} ${u.username} ${u.email || ''} ${u.country || ''}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <section className="admin-page">
      <p className="eyebrow">Community overview</p>
      <h1>Admin</h1>
      <div className="admin-stats">
        <div><span>Users</span><strong>{data.users.length}</strong></div>
        <div><span>Articles</span><strong>{data.posts}</strong></div>
      </div>
      <p className="muted">To manage articles or comments, <Link to="/">open an article</Link>.</p>
      {error && <p className="error">{error}</p>}
      <label className="admin-search">Find a user<input type="search" placeholder="Search name, username, email, or country" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      <div className="admin-users">
        {users.map((u) => (
          <article className="admin-user" key={u._id}>
            <div className="admin-user-info">
              <strong>{u.name}</strong>
              <span>@{u.username}{u.role === 'admin' ? ' · Admin' : ''}{u.blocked ? ' · Blocked' : ''}</span>
              <p className="muted">{[u.phone, u.email, u.country].filter(Boolean).join(' · ') || 'No contact details'} · Joined {date(u.createdAt)}</p>
            </div>
            {u.role !== 'admin' && (
              <div className="admin-actions">
                <button className="btn" onClick={() => act(`/admin/users/${u._id}/block`, 'PUT', `${u.blocked ? 'Unblock' : 'Block'} ${u.name}?`, `This will ${u.blocked ? 'restore access for' : 'prevent access by'} this user.`, `User ${u.blocked ? 'unblocked' : 'blocked'}.`)}>{u.blocked ? 'Unblock' : 'Block'}</button>
                <button className="btn danger" onClick={() => act(`/admin/users/${u._id}`, 'DELETE', `Delete ${u.name}?`, 'This also deletes all of their articles and cannot be undone.', 'User deleted.')}>Delete</button>
              </div>
            )}
          </article>
        ))}
        {!users.length && <div className="empty-state"><h2>No users found</h2><p>Try a different name or clear your search.</p></div>}
      </div>
    </section>
  );
}
