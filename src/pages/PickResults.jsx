import { poster } from '../api.js';
import Title, { TitleToggle, useDisplayTitle } from '../components/Title.jsx';
import './results.css';
import './PickResults.css';

/** The shortlist: every anime swiped right in "find my next watch" mode. */
export default function PickResults({ items, decisions, history, selection, onRemove, onBack, onGenres, onRestart, onMenu, toast }) {
  const displayTitle = useDisplayTitle();
  const byId = new Map(items.map(a => [a.id, a]));
  // In the order they were picked.
  const wanted = history.filter(id => decisions[id] === 'keep').map(id => byId.get(id)).filter(Boolean);
  const undecided = items.filter(a => !decisions[a.id]).length;
  const genreText = selection?.genres?.join(selection.matchAll ? ' + ' : ' / ');

  async function copy() {
    try {
      await navigator.clipboard.writeText(wanted.map(displayTitle).join('\n'));
      toast('Shortlist copied.');
    } catch {
      toast('Could not access the clipboard.');
    }
  }

  return (
    <section className="screen summary-screen">
      <div className="summary">
        <div className="results-head">
          <h2>Your next watch</h2>
          <TitleToggle />
        </div>
        <p className="muted">
          {wanted.length ? `${wanted.length} anime you want to watch` : 'You haven’t picked anything yet'}
          {genreText ? ` · ${genreText}` : ''}
          {undecided ? ` · ${undecided} not swiped yet` : ''}
        </p>

        {wanted.length > 0 ? (
          <ul className="pick-grid">
            {wanted.map(a => (
              <li key={a.id} className="pick-card">
                <a className="cover" href={`https://myanimelist.net/anime/${a.id}`} target="_blank" rel="noreferrer" title="Open on MyAnimeList">
                  {poster(a) ? <img src={poster(a)} alt="" loading="lazy" /> : <div className="no-cover" />}
                  {a.mean != null && <span className="chip score">★ {a.mean.toFixed(2)}</span>}
                </a>
                <Title anime={a} max={30} className="name" />
                <button className="remove" title="Remove from shortlist" aria-label={`Remove ${displayTitle(a)}`} onClick={() => onRemove(a.id)}>✕</button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="col muted">Swipe right on an anime to add it here.</div>
        )}

        <div className="row">
          {undecided > 0 && <button className="btn btn-primary" onClick={onBack}>Keep swiping</button>}
          <button className="btn" onClick={onGenres}>Change genres</button>
          <button className="btn" onClick={copy} disabled={!wanted.length}>Copy list</button>
          <button className="btn" onClick={() => confirm('Clear this shortlist and swipe these genres again?') && onRestart()}>Start over</button>
          <button className="btn" onClick={onMenu}>Menu</button>
        </div>
      </div>
    </section>
  );
}
