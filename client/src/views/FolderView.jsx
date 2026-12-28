import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import PostCard from '../components/PostCard';

export default function FolderView() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const exclude = params.get('exclude') || '';
  const [folder, setFolder] = useState(null);
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setFolder(null);
    setPosts([]);
    setPage(1);
    setError('');
    api(`/folders/${id}`).then((data) => active && setFolder(data)).catch((e) => active && setError(e.message));
    return () => { active = false; };
  }, [id]);
  useEffect(() => {
    let active = true;
    api('/posts?' + new URLSearchParams({ folder: id, page, exclude }))
      .then((data) => {
        if (!active) return;
        setPosts((old) => page === 1 ? data.posts : [...old, ...data.posts]);
        setMore(data.more);
      })
      .catch((e) => active && setError(e.message));
    return () => { active = false; };
  }, [id, page, exclude]);
  if (error && !folder) return <div className="empty-state"><h2>Unable to load this folder</h2><p className="error">{error}</p></div>;
  if (!folder) return <div className="skeleton article-skeleton" aria-label="Loading folder" />;
  return <section className="folder-view">
    <p className="eyebrow">{folder.owner?.name}'s folder</p>
    <h1 dir="auto">{folder.name}</h1>
    {error && <p className="error" role="alert">{error}</p>}
    {posts.map((post) => <PostCard key={post._id} post={post} />)}
    {!posts.length && !error && <p className="muted">No articles in this folder.</p>}
    {more && <button className="btn" onClick={() => setPage((n) => n + 1)}>Show more</button>}
  </section>;
}
