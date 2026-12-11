import { logoutUrl } from '../api.js';

/** Mode picker shown after the list loads. */
export default function Home({ user, count, sorted, picked, onCleanup, onPick }) {
  return (
    <section className="screen">
      <div className="home">
        <div className="who home-who">
          {user.picture && <img src={user.picture} alt="" />}
          <span>{user.name}</span>
        </div>
        <h1>MAL <span className="accent">Swipe</span></h1>
        <p className="muted">{count} anime on your Plan to Watch list. What do you want to do?</p>

        <button className="mode-card" onClick={onPick}>
          <span className="mode-icon">🎯</span>
          <span className="mode-text">
            <strong>Find my next watch</strong>
            <span className="muted small">Choose genres, swipe through matching anime, and get a shortlist.</span>
            {picked > 0 && <span className="mode-note small">{picked} on your current shortlist</span>}
          </span>
        </button>

        <button className="mode-card" onClick={onCleanup}>
          <span className="mode-icon">🧹</span>
          <span className="mode-text">
            <strong>Clean up my list</strong>
            <span className="muted small">Swipe to keep or discard, then apply the discards on MyAnimeList.</span>
            {sorted > 0 && <span className="mode-note small">{sorted} / {count} sorted</span>}
          </span>
        </button>

        <a className="link" href={logoutUrl}>Log out</a>
      </div>
    </section>
  );
}
