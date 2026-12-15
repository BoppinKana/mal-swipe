import { useMemo, useState } from 'react';
import { genreNames, matchesGenres } from '../api.js';
import './GenrePicker.css';

/** Choose which genres to look through. `initial` is the last selection ({ genres, matchAll }). */
export default function GenrePicker({ items, hiddenCount = 0, initial, onStart, onMenu }) {
  const [genres, setGenres] = useState(initial?.genres || []);
  const [matchAll, setMatchAll] = useState(!!initial?.matchAll);
  const [query, setQuery] = useState('');

  // Every genre on the list, most common first.
  const allGenres = useMemo(() => {
    const counts = new Map();
    for (const a of items) for (const g of genreNames(a)) counts.set(g, (counts.get(g) || 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [items]);

  const q = query.trim().toLowerCase();
  const shownGenres = useMemo(
    () => (q ? allGenres.filter(([g]) => g.toLowerCase().includes(q)) : allGenres),
    [allGenres, q],
  );

  const matches = useMemo(
    () => items.filter(a => matchesGenres(a, genres, matchAll)).length,
    [items, genres, matchAll],
  );

  const toggle = g => setGenres(gs => (gs.includes(g) ? gs.filter(x => x !== g) : [...gs, g]));

  // Enter toggles the first result and clears the box, Escape just clears it.
  const onSearchKey = e => {
    if (e.key === 'Enter' && q && shownGenres.length) {
      toggle(shownGenres[0][0]);
      setQuery('');
    } else if (e.key === 'Escape' && query) {
      e.stopPropagation();
      setQuery('');
    }
  };

  return (
    <section className="screen picker-screen">
      <div className="picker">
        <div className="picker-head">
          <h2>What are you in the mood for?</h2>
          <button className="link" onClick={onMenu}>Menu</button>
        </div>
        <p className="muted">Pick one or more genres. You'll swipe through every anime on your Plan to Watch list that fits.</p>
        {hiddenCount > 0 && (
          <p className="muted small">
            Only anime that have finished airing are included ({hiddenCount} still airing or not yet aired are hidden).
          </p>
        )}

        <div className="match-mode" role="radiogroup" aria-label="Match mode">
          <button role="radio" aria-checked={!matchAll} className={!matchAll ? 'on' : ''} onClick={() => setMatchAll(false)}>
            Any selected genre
          </button>
          <button role="radio" aria-checked={matchAll} className={matchAll ? 'on' : ''} onClick={() => setMatchAll(true)}>
            All selected genres
          </button>
        </div>

        {allGenres.length > 0 && (
          <div className="genre-search">
            <input
              type="search"
              placeholder="Search genres…"
              aria-label="Search genres"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={onSearchKey}
            />
            {query && (
              <button className="genre-search-clear" aria-label="Clear search" onClick={() => setQuery('')}>×</button>
            )}
          </div>
        )}

        <div className="genre-grid">
          {shownGenres.map(([g, n]) => (
            <button key={g} className={`genre ${genres.includes(g) ? 'on' : ''}`} aria-pressed={genres.includes(g)} onClick={() => toggle(g)}>
              {g} <span className="count">{n}</span>
            </button>
          ))}
          {!allGenres.length && <p className="muted small">No genre info found on your list.</p>}
          {allGenres.length > 0 && !shownGenres.length && (
            <p className="muted small">No genres match “{query.trim()}”.</p>
          )}
        </div>

        <div className="picker-foot">
          <span className="muted">
            {genres.length
              ? `${genres.length} genre${genres.length > 1 ? 's' : ''} selected · ${matches} matching anime`
              : 'No genres selected'}
          </span>
          {genres.length > 0 && <button className="link" onClick={() => setGenres([])}>Clear</button>}
          <button className="btn btn-primary" disabled={!genres.length || !matches} onClick={() => onStart({ genres, matchAll })}>
            Start swiping
          </button>
        </div>
      </div>
    </section>
  );
}
