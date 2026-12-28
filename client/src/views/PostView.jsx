import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api, date, imageUrl, share } from '../api';
import { useAuth, useFeedback } from '../main';
import RichText from '../components/RichText';

export default function PostView() {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast, dialog } = useFeedback();
  const go = useNavigate();
  const [post, setPost] = useState(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { api(`/posts/${id}`).then(setPost).catch((e) => setError(e.message)); }, [id]);
  if (!post) return error
    ? <div className="empty-state"><h2>Unable to load this article</h2><p className="error">{error}</p></div>
    : <div className="skeleton article-skeleton" aria-label="Loading article" />;

  const admin = user?.role === 'admin';
  const owner = user && post.author?._id === user._id;
  const run = (promise) => { setError(''); return promise.then(setPost).catch((e) => setError(e.message)); };

  const like = () => (user ? run(api(`/posts/${id}/like`, 'POST')) : go('/login'));
  const addComment = (e) => {
    e.preventDefault();
    run(api(`/posts/${id}/comments`, 'POST', { text })).then(() => setText(''));
  };
  const remove = async () => {
    if (!await dialog({ title: 'Delete this article?', message: 'This action cannot be undone.', confirmLabel: 'Delete' })) return;
    await api(`/posts/${id}`, 'DELETE').then(() => go('/')).catch((e) => setError(e.message));
  };
  const sharePost = () => share(post, { toast, dialog });

  return (
    <article className="reading-column">
      <p className="eyebrow">{post.language} · {date(post.createdAt)}</p>
      <h1 dir="auto" className="article-title">{post.title}</h1>
      {post.folder && <p className="article-folder">Folder: <Link dir="auto" to={`/folder/${post.folder._id}?exclude=${post._id}`}>{post.folder.name}</Link></p>}
      <div className="author-row">
        <span className="avatar" aria-hidden="true">{post.author?.name?.trim().split(/\s+/).slice(0, 2).map((name) => name[0]).join('').toUpperCase()}</span>
        <div><strong>{post.author?.name}</strong><span>{post.author?.country}</span></div>
      </div>
      {post.images.length > 0 && (
        <div className="photos" aria-label="Article photos">
          {post.images.map((img) => {
            const url = imageUrl(img);
            return url && <a key={typeof img === 'string' ? img : img.public_id} href={url} target="_blank" rel="noreferrer"><img src={url} alt="" /></a>;
          })}
        </div>
      )}
      <RichText text={post.description} />

      {post.references.length > 0 && (
        <>
          <h2 className="references-title">References</h2>
          <ol>
            {post.references.map((r, i) => (
              <li key={i} dir="auto">{r.link ? <a href={r.link} target="_blank" rel="noreferrer">{r.text || r.link}</a> : r.text}</li>
            ))}
          </ol>
        </>
      )}

      <div className="post-action-bar">
        <button className="btn" onClick={like}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></svg>{post.likes.includes(user?._id) ? 'Liked' : 'Like'} <span>{post.likes.length}</span></button>
        <a className="btn" href="#comments"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.7 8.7 0 0 1-3.4-.7L4 20l1.3-3.4A7.2 7.2 0 0 1 4 12.5 7.5 7.5 0 0 1 12 5a7.5 7.5 0 0 1 8 6.5Z" /></svg>Comment</a>
        <button className="btn" onClick={sharePost}><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.7 10.7 6.6-4.4m-6.6 7 6.6 4.3" /></svg>Share</button>
      </div>
      {(owner || admin) && (
        <div className="actions">
          <Link className="btn" to={`/edit/${id}`}>Edit</Link>
          <button className="btn danger" onClick={remove}>Delete</button>
        </div>
      )}
      {error && <p className="error">{error}</p>}

      <h2 id="comments" className="comments-title">Comments ({post.comments.length})</h2>
      {user ? (
        <form onSubmit={addComment}>
          <textarea dir="auto" rows="3" required maxLength="1000" placeholder="Write a comment" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn">Post comment</button>
        </form>
      ) : <p><Link to="/login">Log in</Link> to like and comment.</p>}
      {post.comments.map((c) => (
        <div className="comment" key={c._id}>
          <p className="muted">
            {c.user?.name}, {date(c.date)}
            {(admin || owner || (user && c.user?._id === user._id)) && (
              <button className="link" onClick={() => run(api(`/posts/${id}/comments/${c._id}`, 'DELETE'))}>Delete</button>
            )}
          </p>
          <p dir="auto">{c.text}</p>
        </div>
      ))}
    </article>
  );
}
