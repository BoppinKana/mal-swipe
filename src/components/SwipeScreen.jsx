import { useEffect, useRef } from 'react';
import SwipeCard from './SwipeCard.jsx';
import { logoutUrl } from '../api.js';

export default function SwipeScreen({ user, items, decisions, history, onDecide, onUndo, onReview }) {
  const topCard = useRef(null);
  const remaining = items.filter(a => !decisions[a.id]);
  const visible = remaining.slice(0, 3);
  const doneCount = items.length - remaining.length;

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
        <div className="who">
          {user.picture && <img src={user.picture} alt="" />}
          <span>{user.name}</span>
        </div>
        <div className="progress">
          {doneCount} / {items.length}
          <div className="bar"><div style={{ width: `${items.length ? (doneCount / items.length) * 100 : 0}%` }} /></div>
        </div>
        <div className="top-actions">
          <button className="link" onClick={onReview}>Review</button>
          <a className="link" href={logoutUrl}>Log out</a>
        </div>
      </header>

      <div className="deck">
        {visible.length === 0 ? (
          <div className="empty">
            <h2>All done!</h2>
            <p className="muted">
              {items.length ? `You've sorted all ${items.length} anime.` : 'Your Plan to Watch list is empty.'}
            </p>
            {items.length > 0 && <button className="btn btn-primary" onClick={onReview}>See results</button>}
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
            />
          )).reverse()
        )}
      </div>

      <div className="controls">
        <button className="round nope" title="Discard (←)" aria-label="Discard"
          disabled={!visible.length} onClick={() => topCard.current?.swipe('left')}>✕</button>
        <button className="round undo" title="Undo (Backspace)" aria-label="Undo"
          disabled={!history.length} onClick={onUndo}>↶</button>
        <button className="round keep" title="Keep (→)" aria-label="Keep"
          disabled={!visible.length} onClick={() => topCard.current?.swipe('right')}>♥</button>
      </div>
      <p className="hint muted">Drag the card, use the buttons, or ← / → keys. Tap a card for its synopsis.</p>
    </section>
  );
}
