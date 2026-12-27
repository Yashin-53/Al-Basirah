import { Link } from 'react-router-dom';

// [word](https://site.com) = web link, [[Topic]] = find articles on Topic
const pattern = /(\[\[[^\]\n]+\]\]|\[[^\]\n]+\]\(https?:\/\/[^\s)]+(?:\([^\s)]*\))?[^\s)]*\))/g;

export default function RichText({ text }) {
  return (
    <div className="body" dir="auto">
      {text.split(pattern).map((part, i) => {
        if (i % 2 === 0) return part;
        if (part.startsWith('[[')) {
          const topic = part.slice(2, -2);
          return <Link key={i} to={`/?q=${encodeURIComponent(topic)}`}>{topic}</Link>;
        }
        const cut = part.indexOf('](');
        return <a key={i} href={part.slice(cut + 2, -1)} target="_blank" rel="noreferrer">{part.slice(1, cut)}</a>;
      })}
    </div>
  );
}
