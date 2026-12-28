import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Link, NavLink, Navigate, useLocation } from 'react-router-dom';
import { api } from './api';
import Home from './views/Home';
import PostView from './views/PostView';
import FolderView from './views/FolderView';
import Editor from './views/Editor';
import { Login, Register, Profile } from './views/Account';
import Admin from './views/Admin';
import './styles.css';

const Auth = createContext();
const Feedback = createContext(null);
export const useAuth = () => useContext(Auth);
export const useFeedback = () => useContext(Feedback);

function TabIcon({ name }) {
  const paths = {
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-7h6v7" /></>,
    write: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4Z" /></>,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M5 21a7 7 0 0 1 14 0" /></>,
    admin: <><path d="M12 3 20 7v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7Z" /><path d="m9 12 2 2 4-4" /></>,
    login: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" /></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function Navigation({ user }) {
  const location = useLocation();
  const items = [
    { to: '/', label: 'Home', icon: 'home', end: true },
    ...(user ? [{ to: '/write', label: 'Write', icon: 'write', gold: true }] : []),
    user
      ? { to: '/profile', label: 'Profile', icon: 'profile' }
      : { to: '/login', label: 'Log in', icon: 'login' },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin', icon: 'admin' }] : []),
  ];
  return (
    <nav className="site-nav" aria-label="Main navigation">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => `nav-item${isActive ? ' is-active' : ''}${item.gold ? ' nav-write' : ''}`}
          aria-current={location.pathname === item.to ? 'page' : undefined}
        >
          <TabIcon name={item.icon} />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [dialog, setDialog] = useState(null);
  const [dialogValue, setDialogValue] = useState('');
  const pendingDialog = useRef(null);
  const toastTimer = useRef(null);

  useEffect(() => {
    api('/auth/me').then(setUser).catch(() => localStorage.removeItem('token')).finally(() => setReady(true));
  }, []);

  const signIn = ({ user, token }) => { localStorage.setItem('token', token); setUser(user); };
  const signOut = () => { localStorage.removeItem('token'); setUser(null); };
  if (!ready) return <main className="wrap"><div className="skeleton skeleton-line" aria-label="Loading" /></main>;
  const need = (page) => (user ? page : <Navigate to="/login" />);
  const toast = (message) => {
    setToastMessage(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMessage(''), 3200);
  };
  const openDialog = (options) => new Promise((resolve) => {
    pendingDialog.current = resolve;
    setDialogValue(options.value || '');
    setDialog(options);
  });
  const finishDialog = (accepted) => {
    if (pendingDialog.current) {
      pendingDialog.current(accepted ? (dialog?.type === 'prompt' ? dialogValue : true) : (dialog?.type === 'prompt' ? null : false));
      pendingDialog.current = null;
    }
    setDialog(null);
  };

  return (
    <Auth.Provider value={{ user, setUser, signIn, signOut }}>
      <Feedback.Provider value={{ toast, dialog: openDialog }}>
      <BrowserRouter>
        <header className="site-header">
          <Link to="/" className="brand">Al-Basirah <span lang="ar">البصيرة</span></Link>
          <Navigation user={user} />
        </header>
        <main className="wrap">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/post/:id" element={<PostView />} />
            <Route path="/folder/:id" element={<FolderView />} />
            <Route path="/write" element={need(<Editor />)} />
            <Route path="/edit/:id" element={need(<Editor />)} />
            <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
            <Route path="/register" element={user ? <Navigate to="/" /> : <Register />} />
            <Route path="/profile" element={need(<Profile />)} />
            <Route path="/admin" element={user?.role === 'admin' ? <Admin /> : <Navigate to="/" />} />
            <Route path="*" element={<p>Page not found. <Link to="/">Go home</Link></p>} />
          </Routes>
        </main>
        {toastMessage && <div className="toast" role="status">{toastMessage}</div>}
        {dialog && (
          <div className="sheet-backdrop">
            <form className="bottom-sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" onSubmit={(e) => { e.preventDefault(); finishDialog(true); }}>
              <div className="sheet-handle" />
              <h2 id="sheet-title">{dialog.title}</h2>
              {dialog.message && <p>{dialog.message}</p>}
              {dialog.type === 'prompt' && <input autoFocus dir="auto" maxLength={dialog.maxLength} aria-label={dialog.inputLabel || 'Value'} value={dialogValue} onFocus={(e) => e.currentTarget.select()} onChange={(e) => setDialogValue(e.target.value)} />}
              <div className="sheet-actions">
                <button type="button" className="btn" onClick={() => finishDialog(false)}>{dialog.cancelLabel || 'Cancel'}</button>
                <button type="submit" className="btn gold">{dialog.confirmLabel || 'Continue'}</button>
              </div>
            </form>
          </div>
        )}
      </BrowserRouter>
      </Feedback.Provider>
    </Auth.Provider>
  );
}

createRoot(document.getElementById('root')).render(<App />);
