import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, date, imageUrl, languages } from '../api';
import PostCard from '../components/PostCard';

const languageLabels = {
  English: { label: 'English', lang: 'en' },
  Arabic: { label: 'العربية (Arabic)', lang: 'ar', dir: 'rtl' },
  Hindi: { label: 'हिन्दी (Hindi)', lang: 'hi' },
  Urdu: { label: 'اردو (Urdu)', lang: 'ur', dir: 'rtl' },
  Bengali: { label: 'বাংলা (Bengali)', lang: 'bn' },
  Spanish: { label: 'Español (Spanish)', lang: 'es' },
  French: { label: 'Français (French)', lang: 'fr' },
  Chinese: { label: '中文 (Chinese)', lang: 'zh' },
  Portuguese: { label: 'Português (Portuguese)', lang: 'pt' },
  Russian: { label: 'Русский (Russian)', lang: 'ru' },
  Indonesian: { label: 'Bahasa Indonesia (Indonesian)', lang: 'id' },
  German: { label: 'Deutsch (German)', lang: 'de' },
  Japanese: { label: '日本語 (Japanese)', lang: 'ja' },
  Turkish: { label: 'Türkçe (Turkish)', lang: 'tr' },
  Persian: { label: 'فارسی (Persian)', lang: 'fa', dir: 'rtl' },
};
const primaryLanguages = ['English', 'Hindi', 'Urdu', 'Arabic', 'Bengali'];

export default function Home() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [moreOpen, setMoreOpen] = useState(false);
  const q = params.get('q') || '';
  const language = params.get('language') || '';
  const filtered = Boolean(q || language);
  const featuredImage = data?.posts[0] ? imageUrl(data.posts[0].images[0]) : '';
  const moreLanguages = languages.filter((item) => !primaryLanguages.includes(item));
  const selectedMoreLanguage = moreLanguages.includes(language) ? language : '';

  const change = (key, value) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setPage(1);
    setParams(next, { replace: true });
  };

  useEffect(() => {
    let active = true;
    setError('');
    api('/posts?' + new URLSearchParams({ q, language, page }))
      .then((res) => active && setData((old) => (page > 1 ? { ...res, posts: [...old.posts, ...res.posts] } : res)))
      .catch((e) => active && setError(e.message));
    return () => { active = false; };
  }, [q, language, page]);

  return (
    <>
      <section className="home-intro">
        <p className="eyebrow">A place for thoughtful reading</p>
        <h1>Welcome to Al-Basirah</h1>
        <p>Explore reflections, ideas, and knowledge shared by our community.</p>
      </section>
      <div className="home-search">
        <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg>
        <input dir="auto" type="search" aria-label="Search articles" placeholder="Search articles and ideas" value={q} onChange={(e) => change('q', e.target.value)} />
      </div>
      <div className="language-chips" role="group" aria-label="Filter by language">
        <button type="button" className={`chip${language ? '' : ' selected'}`} lang="en" dir="ltr" aria-pressed={!language} onClick={() => change('language', '')}>All</button>
        {primaryLanguages.map((item) => {
          const label = languageLabels[item];
          return <button type="button" key={item} className={`chip${language === item ? ' selected' : ''}`} lang={label.lang} dir={label.dir || 'auto'} aria-pressed={language === item} onClick={() => change('language', language === item ? '' : item)}>{label.label}</button>;
        })}
        {selectedMoreLanguage && (
          <button type="button" className="chip selected" lang={languageLabels[selectedMoreLanguage].lang} dir={languageLabels[selectedMoreLanguage].dir || 'auto'} aria-pressed="true" onClick={() => change('language', '')}>{languageLabels[selectedMoreLanguage].label}</button>
        )}
        <button type="button" className="chip more-chip" lang="en" dir="ltr" aria-haspopup="dialog" aria-expanded={moreOpen} onClick={() => setMoreOpen(true)}>More</button>
      </div>
      {moreOpen && (
        <div className="sheet-backdrop" onClick={() => setMoreOpen(false)}>
          <section className="bottom-sheet language-sheet" role="dialog" aria-modal="true" aria-labelledby="language-sheet-title" onKeyDown={(e) => { if (e.key === 'Escape') setMoreOpen(false); }} onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="language-sheet-heading">
              <h2 id="language-sheet-title">More languages</h2>
              <button type="button" className="link" onClick={() => setMoreOpen(false)}>Close</button>
            </div>
            <div className="language-options">
              {moreLanguages.map((item) => {
                const label = languageLabels[item];
                return <button type="button" key={item} className={`language-option${language === item ? ' selected' : ''}`} lang={label.lang} dir={label.dir || 'auto'} aria-pressed={language === item} onClick={() => { change('language', language === item ? '' : item); setMoreOpen(false); }}>{label.label}</button>;
              })}
            </div>
          </section>
        </div>
      )}
      {error && <p className="error">{error}</p>}
      {!data && !error && <div className="home-skeletons" aria-label="Loading articles">
        <div className="skeleton skeleton-feature" />
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
      </div>}
      {data?.posts.length > 0 && !filtered && (
        <article className="featured-article">
          <Link to={`/post/${data.posts[0]._id}`} className="featured-link">
            {featuredImage && <img className="featured-image" src={featuredImage} alt="" />}
            <div className="featured-copy">
              <span className="eyebrow">Latest article</span>
              <h2 dir="auto">{data.posts[0].title}</h2>
              <p dir="auto">{data.posts[0].description.replace(/\[\[?([^\]]+)\]\]?(\([^)]*\))?/g, '$1')}</p>
              <span className="featured-meta">{data.posts[0].author?.name} · {date(data.posts[0].createdAt)} · {data.posts[0].language}</span>
            </div>
          </Link>
        </article>
      )}
      {data?.posts.slice(!filtered && data.posts.length ? 1 : 0).map((p) => <PostCard key={p._id} post={p} />)}
      {data && !data.posts.length && <div className="empty-state"><h2>No articles found</h2><p>Try another search or language, or clear your filters to explore all articles.</p></div>}
      {data?.more && <button className="btn" onClick={() => setPage(page + 1)}>Show more</button>}
    </>
  );
}
