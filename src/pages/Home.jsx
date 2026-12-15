import { useMemo } from 'react';
import { poster } from '../api.js';
import './Home.css';

const withPoster = items => items.filter(a => poster(a));

/**
 * Three covers from the user's list: fanned out like a hand of cards ("fan") or a small stacked deck ("stack").
 * Falls back to the emoji when the list has no cover art.
 */
function CoverArt({ items, layout, fallback }) {
  if (!items.length) return <span className="mode-icon">{fallback}</span>;
  return (
    <span className={`mode-art ${layout}`} aria-hidden="true">
      {items.map(a => <img key={a.id} src={a.main_picture?.medium || poster(a)} alt="" loading="lazy" draggable="false" />)}
    </span>
  );
}

/** Mode picker shown after the list loads. `finished` = the anime "find my next watch" can suggest. */
export default function Home({ user, items, finished, sorted, picked, onCleanup, onPick, onLogout }) {
  // Fan: the three best-rated finished anime. Stack: the three most recently updated on the list.
  const fan = useMemo(
    () => withPoster(finished).sort((a, b) => (b.mean ?? 0) - (a.mean ?? 0)).slice(0, 3),
    [finished],
  );
  const stack = useMemo(() => withPoster(items).slice(0, 3).reverse(), [items]);
  const count = items.length;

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
          <CoverArt items={fan.length === 3 ? [fan[1], fan[2], fan[0]] : fan} layout="fan" fallback="🎯" />
          <span className="mode-text">
            <strong>Find my next watch</strong>
            <span className="muted small">Choose genres, swipe through matching anime, and get a shortlist.</span>
            {picked > 0 && <span className="mode-note small">{picked} on your current shortlist</span>}
          </span>
        </button>

        <button className="mode-card" onClick={onCleanup}>
          <CoverArt items={stack} layout="stack" fallback="🧹" />
          <span className="mode-text">
            <strong>Clean up my list</strong>
            <span className="muted small">Swipe to keep or discard, then apply the discards on MyAnimeList.</span>
            {sorted > 0 && <span className="mode-note small">{sorted} / {count} sorted</span>}
          </span>
        </button>

        <div className="home-foot">
          <button className="link" onClick={onLogout}>{user.guest ? 'Change user' : 'Log out'}</button>
        </div>
      </div>
    </section>
  );
}
