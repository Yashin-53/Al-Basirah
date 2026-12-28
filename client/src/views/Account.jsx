import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getNames } from 'country-list';
import { api } from '../api';
import { useAuth, useFeedback } from '../main';
import PostCard from '../components/PostCard';

const countries = getNames().sort();

// one small form used by login, register and profile
function Form({ title, fields, sections, initial = {}, button, onSubmit, children }) {
  const [values, setValues] = useState(initial);
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setMessage('');
    try { setMessage((await onSubmit(values)) || ''); }
    catch (err) { setMessage(err.message); }
  };

  const renderFields = (items) => items.map(([name, label, type = 'text', required]) => {
    const props = { required, value: values[name] || '', onChange: (e) => setValues({ ...values, [name]: e.target.value }) };
    return (
      <label key={name}>{label}
        {type === 'country'
          ? <select dir="auto" {...props}><option value="">Choose country</option>{countries.map((c) => <option key={c}>{c}</option>)}</select>
          : type === 'password'
            ? <span className="password-field"><input dir="auto" type={showPassword ? 'text' : 'password'} autoComplete={name === 'password' && title === 'Log in' ? 'current-password' : 'new-password'} {...props} /><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide' : 'Show'}</button></span>
            : <input dir="auto" type={type} {...props} />}
      </label>
    );
  });

  return (
    <form className="account-form" onSubmit={submit}>
      <h1>{title}</h1>
      {sections
        ? sections.map((section) => <fieldset className="account-section" key={section.title}><legend>{section.title}</legend>{renderFields(section.fields)}</fieldset>)
        : renderFields(fields)}
      {message && <p role="status" className={message === 'Saved' ? 'success-message' : 'error'}>{message}</p>}
      <button className="btn gold">{button}</button>
      {children}
    </form>
  );
}

const details = [
  ['name', 'Name', 'text', true], ['country', 'Country', 'country', true],
  ['address', 'Address', 'text', true], ['phone', 'Phone', 'tel', true], ['email', 'Email (optional)', 'email'],
];
const username = ['username', 'Username', 'text', true];
const password = ['password', 'Password', 'password', true];

export function Login() {
  const { signIn } = useAuth();
  return (
    <Form title="Log in" button="Log in" fields={[username, password]} onSubmit={async (v) => signIn(await api('/auth/login', 'POST', v))}>
      <p>New here? <Link to="/register">Create an account</Link></p>
    </Form>
  );
}

export function Register() {
  const { signIn } = useAuth();
  const go = useNavigate();
  return (
    <Form title="Create account" button="Create account" sections={[
      { title: 'Account', fields: [username, password] },
      { title: 'Your details', fields: details },
    ]}
      onSubmit={async (v) => { signIn(await api('/auth/register', 'POST', v)); go('/'); }} />
  );
}

export function Profile() {
  const { user, setUser, signOut } = useAuth();
  const { dialog } = useFeedback();
  const [folders, setFolders] = useState([]);
  const [noFolderCount, setNoFolderCount] = useState(0);
  const [tab, setTab] = useState('articles');
  const [error, setError] = useState('');
  const [folderError, setFolderError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    api(`/users/${user._id}/folders`).then((data) => {
      setFolders(data.folders);
      setNoFolderCount(data.noFolderCount);
    }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [user._id, refresh]);
  const initials = user.name?.trim().split(/\s+/).slice(0, 2).map((name) => name[0]).join('').toUpperCase();
  const createFolder = async () => {
    const name = await dialog({ type: 'prompt', title: 'New folder', message: 'Choose a name up to 50 characters.', inputLabel: 'Folder name', maxLength: 50, confirmLabel: 'Create' });
    if (name === null) return;
    try {
      await api(`/users/${user._id}/folders`, 'POST', { name });
      setFolderError('');
      setRefresh((n) => n + 1);
    } catch (e) { setFolderError(e.message); }
  };
  const renameFolder = async (folder) => {
    const name = await dialog({ type: 'prompt', title: 'Rename folder', value: folder.name, inputLabel: 'Folder name', maxLength: 50, confirmLabel: 'Save' });
    if (name === null) return;
    try {
      await api(`/folders/${folder._id}`, 'PUT', { name });
      setFolderError('');
      setRefresh((n) => n + 1);
    } catch (e) { setFolderError(e.message); }
  };
  const deleteFolder = async (folder) => {
    if (!await dialog({ title: `Delete “${folder.name}”?`, message: 'Articles will stay published and move to No folder.', confirmLabel: 'Delete' })) return;
    try {
      await api(`/folders/${folder._id}`, 'DELETE');
      setFolderError('');
      setRefresh((n) => n + 1);
    } catch (e) { setFolderError(e.message); }
  };

  return (
    <section className="profile-page">
      <div className="profile-heading">
        <span className="avatar profile-avatar" aria-hidden="true">{initials}</span>
        <div><h1>{user.name}</h1><p className="muted">@{user.username}{user.country ? ` · ${user.country}` : ''}</p></div>
      </div>
      <div className="profile-tabs" role="tablist" aria-label="Profile sections">
        <button type="button" role="tab" aria-selected={tab === 'articles'} className={tab === 'articles' ? 'selected' : ''} onClick={() => setTab('articles')}>My articles</button>
        <button type="button" role="tab" aria-selected={tab === 'details'} className={tab === 'details' ? 'selected' : ''} onClick={() => setTab('details')}>Edit details</button>
      </div>
      {tab === 'details' ? (
        <Form title="Edit details" button="Save changes" initial={user}
          fields={[...details.map(([n, l, t]) => [n, l, t, n === 'name' || n === 'country']), ['password', 'New password (leave empty to keep)', 'password']]}
          onSubmit={async (v) => { setUser(await api('/auth/me', 'PUT', v)); return 'Saved'; }}>
          <button type="button" className="btn" onClick={signOut}>Log out</button>
        </Form>
      ) : (
        <section role="tabpanel" aria-label="My articles">
          <div className="folder-heading"><h2>My folders</h2><button className="btn" onClick={createFolder}>+ New folder</button></div>
          {error && <p className="error" role="alert">Unable to load your folders: {error}</p>}
          {folderError && <p className="error" role="alert">{folderError}</p>}
          {loading && <div className="skeleton skeleton-card" aria-label="Loading folders" />}
          {!loading && !error && <>
            {folders.map((folder) => <section className="folder-group" key={folder._id}>
              <div className="folder-group-heading"><h3 dir="auto">{folder.name} <span>({folder.articleCount})</span></h3><div className="actions"><button className="link" onClick={() => renameFolder(folder)}>Rename</button><button className="link danger-link" onClick={() => deleteFolder(folder)}>Delete</button></div></div>
              <FolderArticles key={`${folder._id}-${refresh}`} owner={user._id} folderId={folder._id} />
            </section>)}
            <section className="folder-group">
              <div className="folder-group-heading"><h3>No folder <span>({noFolderCount})</span></h3></div>
              <FolderArticles key={`none-${refresh}`} owner={user._id} folderId="none" />
            </section>
          </>}
        </section>
      )}
    </section>
  );
}

function FolderArticles({ owner, folderId }) {
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    setLoading(true);
    api('/posts?' + new URLSearchParams({ author: owner, folder: folderId, page }))
      .then((data) => {
        if (!active) return;
        setPosts((old) => page === 1 ? data.posts : [...old, ...data.posts]);
        setMore(data.more);
        setError('');
      })
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [owner, folderId, page]);
  return <>
    {error && <p className="error">Unable to load articles: {error}</p>}
    {loading && page === 1 && <div className="skeleton skeleton-card" aria-label="Loading articles" />}
    {!loading && !error && !posts.length && <p className="muted">No articles in this folder yet.</p>}
    {posts.map((post) => <PostCard key={post._id} post={post} />)}
    {more && <button className="btn" onClick={() => setPage((n) => n + 1)}>Show more</button>}
  </>;
}
