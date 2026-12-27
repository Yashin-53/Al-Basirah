import { Link } from 'react-router-dom';
import { date, imageUrl, share } from '../api';
import { useFeedback } from '../main';

export default function PostCard({ post }) {
  const feedback = useFeedback();
  const cover = imageUrl(post.images[0]);
  return (
    <article className="item">
      <Link to={`/post/${post._id}`} className="item-main">
        {cover && <img src={cover} alt="" loading="lazy" />}
        <div>
          <h2 dir="auto">{post.title}</h2>
          <p dir="auto" className="excerpt">{post.description.replace(/\[\[?([^\]]+)\]\]?(\([^)]*\))?/g, '$1')}</p>
        </div>
      </Link>
      <div className="meta">
        <span>{post.author?.name} · {date(post.createdAt)} · {post.language}</span>
        <span className="item-stats">
          <span aria-label={`${post.likes.length} likes`}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></svg>{post.likes.length}</span>
          <span aria-label={`${post.comments.length} comments`}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.7 8.7 0 0 1-3.4-.7L4 20l1.3-3.4A7.2 7.2 0 0 1 4 12.5 7.5 7.5 0 0 1 12 5a7.5 7.5 0 0 1 8 6.5Z" /></svg>{post.comments.length}</span>
        </span>
        <button className="link" onClick={() => share(post, feedback)}>Share</button>
      </div>
    </article>
  );
}
