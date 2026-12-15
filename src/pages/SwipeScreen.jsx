import { useEffect, useRef } from 'react';
import { playSfx } from '../audio.js';
import SoundControls from '../components/SoundControls.jsx';
import SiteIcon from '../components/SiteIcon.jsx';
import SwipeCard from '../components/SwipeCard.jsx';
import { TitleToggle } from '../components/Title.jsx';
import ThemeToggle from '../components/Theme.jsx';
import './SwipeScreen.css';

const CLEANUP_TEXT = {
  modeLabel: 'Cleaning up your list',
  keepStamp: 'KEEP', nopeStamp: 'NOPE', keep: 'Keep', nope: 'Discard',
  review: 'Review', results: 'See results', showKept: false,
  done: n => `You've sorted all ${n} anime.`,
  empty: 'Your Plan to Watch list is empty.',
  hint: 'Drag the card, use the buttons, or ← / → keys. Tap a card for its synopsis.',
};

/**
 * Card stack + controls. Used by both modes; `text` overrides the wording (see CLEANUP_TEXT),
 * `blurb` shows a short synopsis on each card, `highlight` marks genres on the cards.
 */
export default function SwipeScreen({
  user, items, decisions, history, onDecide, onUndo, onReview, onMenu, onLogout,
  text: textOverrides, blurb = false, highlight, subtitle,
}) {
  const text = { ...CLEANUP_TEXT, ...textOverrides };
  const topCard = useRef(null);
  const remaining = items.filter(a => !decisions[a.id]);
  const visible = remaining.slice(0, 3);
  const doneCount = items.length - remaining.length;
  const keptCount = items.filter(a => decisions[a.id] === 'keep').length;

  // A little pop each time a new anime comes to the top of the deck, including the first one.
  const topId = visible[0]?.id;
  const prevTop = useRef(null);
  useEffect(() => {
    if (topId != null && topId !== prevTop.current) playSfx('pop');
    prevTop.current = topId;
  }, [topId]);

  // Keyboard: ← discard, → keep, Backspace/Z undo.
  useEffect(() => {
    function onKey(e) {
      if (e.target.matches('input, select, textarea')) return;
      if (e.key === 'ArrowLeft') topCard.current?.swipe('left');
      else if (e.key === 'ArrowRight') topCard.current?.swipe('right');
      else if (e.key === 'Backspace' || e.key.toLowerCase() === 'z') { e.preventDefault(); onUndo(); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onUndo]);

  return (
    <section className="screen swipe-screen">
      <header className="topbar">
        <div className="nav-left">
          <SiteIcon onClick={onMenu} />
          <SoundControls />
        </div>
        <div className="progress">
          {doneCount} / {items.length}
          <div className="bar"><div style={{ width: `${items.length ? (doneCount / items.length) * 100 : 0}%` }} /></div>
        </div>
        <div className="top-actions">
          <button className="nav-cta" onClick={onReview} title={text.results}>
            {text.review}{text.showKept && <span className="badge">{keptCount}</span>}
          </button>
          <span className="nav-sep" />
          <div className="who nav-who" title={user.name}>
            {user.picture && <img src={user.picture} alt="" />}
            <span>{user.name}</span>
          </div>
          <button className="link" onClick={onLogout}>{user.guest ? 'Change user' : 'Log out'}</button>
          <ThemeToggle />
        </div>
      </header>
      <div className="subbar">
        <span className="subtitle muted small" title={subtitle}>{subtitle}</span>
        <TitleToggle />
      </div>

      <div className="deck">
        {visible.length === 0 ? (
          <div className="empty">
            <h2>All done!</h2>
            <p className="muted">{items.length ? text.done(items.length) : text.empty}</p>
            {items.length > 0 && <button className="btn btn-primary" onClick={onReview}>{text.results}</button>}
          </div>
        ) : (
          // Render back-to-front so the top card is last in the DOM.
          visible.map((anime, i) => (
            <SwipeCard
              key={anime.id}
              ref={i === 0 ? topCard : null}
              anime={anime}
              depth={i}
              onDecide={onDecide}
              labels={{ keep: text.keepStamp, nope: text.nopeStamp }}
              blurb={blurb}
              highlight={highlight}
            />
          )).reverse()
        )}
      </div>

      <div className="controls">
        <button className="round nope" title={`${text.nope} (←)`} aria-label={text.nope}
          disabled={!visible.length} onClick={() => topCard.current?.swipe('left')}>✕</button>
        <button className="round undo" title="Undo (Backspace)" aria-label="Undo"
          disabled={!history.length} onClick={onUndo}>↶</button>
        <button className="round keep" title={`${text.keep} (→)`} aria-label={text.keep}
          disabled={!visible.length} onClick={() => topCard.current?.swipe('right')}>♥</button>
      </div>
      {/* Which mode you're in, right under the buttons. */}
      <div className="swipe-foot">
        <span className="mode-banner"><span aria-hidden="true">{text.modeIcon}</span> {text.modeLabel}</span>
      </div>
      <p className="hint muted">{text.hint}</p>
    </section>
  );
}
