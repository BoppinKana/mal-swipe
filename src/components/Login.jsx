import { useState } from 'react';
import { loginUrl } from '../api.js';

export default function Login({ error, onGuest }) {
  const [name, setName] = useState('');
  return (
    <section className="screen">
      <div className="login-box">
        <h1>MAL <span className="accent">Swipe</span></h1>
        <p className="muted">Clear out your Plan to Watch list. Swipe right to keep, left to discard.</p>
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
