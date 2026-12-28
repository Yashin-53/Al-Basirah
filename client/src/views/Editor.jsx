import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, languages } from '../api';
import { useAuth, useFeedback } from '../main';

const empty = { title: '', description: '', language: 'English', references: [] };

export default function Editor() {
  const { id } = useParams();
  const go = useNavigate();
  const box = useRef();
  const fileInput = useRef();
  const [post, setPost] = useState(empty);
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(Boolean(id));
  const [folders, setFolders] = useState([]);
  const { user } = useAuth();
  const { dialog } = useFeedback();
  const previews = useMemo(() => files.map((file) => ({ file, url: URL.createObjectURL(file) })), [files]);

  useEffect(() => () => previews.forEach(({ url }) => URL.revokeObjectURL(url)), [previews]);

  useEffect(() => {
    setPost(empty);
    setError('');
    if (!id) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    api(`/posts/${id}`)
      .then((data) => active && setPost(data))
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [id]);
  const folderOwner = post.author?._id || post.author || user?._id;
  useEffect(() => {
    if (!folderOwner) return;
    let active = true;
    api(`/users/${folderOwner}/folders`)
      .then((data) => active && setFolders(data.folders))
      .catch((e) => active && setError(e.message));
    return () => { active = false; };
  }, [folderOwner]);
  useEffect(() => {
    if (box.current) {
      box.current.style.height = 'auto';
      box.current.style.height = `${box.current.scrollHeight}px`;
    }
  }, [post.description]);

  const set = (key, value) => setPost((p) => ({ ...p, [key]: value }));
  const setRef = (i, key, value) => set('references', post.references.map((r, n) => (n === i ? { ...r, [key]: value } : r)));

  const addLink = () => {
    const { selectionStart: a, selectionEnd: b, value } = box.current;
    const selected = value.slice(a, b);
    const word = selected.trim();
    if (!word) return setError('Select a word in the article first');
    const start = a + selected.indexOf(word);
    const end = start + word.length;
    const url = dialog({
      type: 'prompt',
      title: 'Link selected word',
      message: 'Paste a web address, or leave it empty to link to Al-Basirah articles about this topic.',
      inputLabel: 'Web address',
      confirmLabel: 'Add link',
    });
    url.then((valueToLink) => {
      if (valueToLink === null) return;
      if (valueToLink && !/^https?:\/\//.test(valueToLink)) return setError('Link must start with http:// or https://');
      const link = valueToLink ? `[${word}](${valueToLink})` : `[[${word}]]`;
      set('description', value.slice(0, start) + link + value.slice(end));
      setError('');
      requestAnimationFrame(() => {
        box.current?.focus();
        box.current?.setSelectionRange(start + 1, start + 1 + word.length);
      });
    });
  };

  const pick = (e) => {
    const list = [...e.target.files];
    const invalid = files.length + list.length > 4 || list.some((f) => f.size > 5 * 1024 * 1024);
    setError(invalid ? 'Choose up to 4 photos, 5MB each' : '');
    if (invalid) {
      e.target.value = '';
      return;
    }
    setFiles([...files, ...list]);
  };
  const removeFile = (index) => {
    setFiles(files.filter((_, i) => i !== index));
    if (fileInput.current) fileInput.current.value = '';
  };
  const createFolder = async () => {
    const name = await dialog({ type: 'prompt', title: 'New folder', message: 'Choose a name up to 50 characters.', inputLabel: 'Folder name', maxLength: 50, confirmLabel: 'Create' });
    if (name === null) return;
    try {
      const folder = await api(`/users/${folderOwner}/folders`, 'POST', { name });
      setFolders((old) => [...old, folder].sort((a, b) => a.name.localeCompare(b.name)));
      set('folder', folder._id);
      setError('');
    } catch (e) { setError(e.message); }
  };

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    const form = new FormData();
    ['title', 'description', 'language'].forEach((k) => form.append(k, post[k]));
    form.append('folder', post.folder?._id || post.folder || '');
    form.append('references', JSON.stringify(post.references));
    files.forEach((f) => form.append('images', f));
    try {
      const saved = await api(id ? `/posts/${id}` : '/posts', id ? 'PUT' : 'POST', form);
      go(`/post/${saved._id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (loading) return <div className="skeleton editor-skeleton" aria-label="Loading article editor" />;

  return (
    <form className="editor-form" onSubmit={save}>
      <p className="eyebrow">{id ? 'Refine your work' : 'Share what you have learned'}</p>
      <label className="editor-title-label">Title<input dir="auto" className="editor-title-input" aria-label="Article title" placeholder="Give your article a thoughtful title" required maxLength="150" value={post.title} onChange={(e) => set('title', e.target.value)} /></label>
      <label>Language
        <select value={post.language} onChange={(e) => set('language', e.target.value)}>
          {languages.map((l) => <option key={l}>{l}</option>)}
        </select>
      </label>
      <label>Folder
        <select dir="auto" value={post.folder?._id || post.folder || ''} onChange={(e) => e.target.value === '__new' ? createFolder() : set('folder', e.target.value)}>
          <option value="">No folder</option>
          {folders.map((folder) => <option dir="auto" key={folder._id} value={folder._id}>{folder.name}</option>)}
          <option value="__new">+ New folder</option>
        </select>
      </label>
      <div className="editor-body">
        <label htmlFor="article-body">Article</label>
        <div className="editor-toolbar">
          <button type="button" className="btn" onClick={addLink}><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.1 0l3-3A5 5 0 0 0 13 2.9l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.1 0l-3 3A5 5 0 0 0 11 21.1l1.7-1.7" /></svg>Link selected word</button>
          <span>{post.description.length.toLocaleString()} / 30,000</span>
        </div>
        <textarea id="article-body" ref={box} dir="auto" className="editor-textarea" rows="10" required maxLength="30000" placeholder="Begin writing…" value={post.description} onChange={(e) => set('description', e.target.value)} />
      </div>
      <label>Photos (up to 4, 5MB each){id && ', new photos replace old ones'}
        <input ref={fileInput} type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif" onChange={pick} />
      </label>
      {previews.length > 0 && <div className="photo-previews" aria-label="Selected photo previews">
        {previews.map(({ file, url }, i) => (
          <div className="photo-preview" key={`${file.name}-${file.lastModified}-${i}`}>
            <img src={url} alt={`Preview: ${file.name}`} />
            <button type="button" className="btn danger" onClick={() => removeFile(i)} aria-label={`Remove ${file.name}`}>Remove</button>
          </div>
        ))}
      </div>}
      {id && post.images?.length > 0 && <p className="muted">Current photos will be replaced when you add new photos.</p>}
      <h3>References (optional)</h3>
      {post.references.map((r, i) => (
        <div className="ref" key={i}>
          <input dir="auto" placeholder="Name of video, book or article" value={r.text || ''} onChange={(e) => setRef(i, 'text', e.target.value)} />
          <input type="url" placeholder="Link (optional)" value={r.link || ''} onChange={(e) => setRef(i, 'link', e.target.value)} />
          <button type="button" className="link" onClick={() => set('references', post.references.filter((_, n) => n !== i))}>Remove</button>
        </div>
      ))}
      <button type="button" className="btn" onClick={() => set('references', [...post.references, { text: '', link: '' }])}>Add reference</button>
      {error && <p className="error">{error}</p>}
      <div className="publish-dock"><button className="btn gold" disabled={busy}>{busy ? 'Saving…' : id ? 'Save changes' : 'Publish'}</button></div>
    </form>
  );
}
