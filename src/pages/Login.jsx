import { useState } from 'react';
import { loginUrl } from '../api.js';
import './Login.css';

export default function Login({ error, onGuest }) {
  const [name, setName] = useState('');
  return (
    <section className="screen">
      <div className="login-box">
        <h1>MAL <span className="accent">Swipe</span></h1>
        <p className="muted">Swipe through your Plan to Watch list: find your next watch by genre, or clear out what you no longer want.</p>
        <a className="btn btn-primary" href={loginUrl}>Log in with MyAnimeList</a>
        <div className="divider"><span>or browse a public list (read-only)</span></div>
        <form className="guest-form" onSubmit={e => { e.preventDefault(); if (name.trim()) onGuest(name.trim()); }}>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="MAL username" autoComplete="off" />
          <button className="btn" type="submit">Go</button>
        </form>
        {error && <p className="error">{error}</p>}
      </div>
    </section>
  );
}
