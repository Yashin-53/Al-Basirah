import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getNames } from 'country-list';
import { api } from '../api';
import { useAuth } from '../main';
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
  const [posts, setPosts] = useState([]);
  const [tab, setTab] = useState('articles');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api(`/posts?author=${user._id}`).then((r) => setPosts(r.posts)).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [user._id]);
  const initials = user.name?.trim().split(/\s+/).slice(0, 2).map((name) => name[0]).join('').toUpperCase();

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
          {error && <p className="error" role="alert">Unable to load your articles: {error}</p>}
          {loading && <div className="skeleton skeleton-card" aria-label="Loading articles" />}
          {!loading && !error && posts.map((p) => <PostCard key={p._id} post={p} />)}
          {!loading && !error && !posts.length && <div className="empty-state"><h2>Your writing begins here</h2><p>You have not written any articles yet. <Link to="/write">Write your first one</Link>.</p></div>}
        </section>
      )}
    </section>
  );
}
