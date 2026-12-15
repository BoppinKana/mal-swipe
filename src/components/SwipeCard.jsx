import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { poster, shortSynopsis } from '../api.js';
import Title, { useDisplayTitle } from './Title.jsx';
import './SwipeCard.css';

const SWIPE_DISTANCE = 110; // px dragged before a release counts as a swipe
const FLICK_SPEED = 0.6;    // px/ms — a fast flick also counts
const EXIT_MS = 280;

const SEASONS = { winter: 'Winter', spring: 'Spring', summer: 'Summer', fall: 'Fall' };
const TYPES = { tv: 'TV', ova: 'OVA', ona: 'ONA', movie: 'Movie', special: 'Special', music: 'Music', tv_special: 'TV Special' };

/**
 * One anime card. Only the top card (depth 0) is interactive.
 * The parent can call ref.current.swipe('left' | 'right') to fly it out from a button/key.
 *   labels:    stamp text for each direction, e.g. { keep: 'KEEP', nope: 'NOPE' }
 *   blurb:     show a shortened synopsis on the card face
 *   highlight: genre names to list first and highlight
 */
const SwipeCard = forwardRef(function SwipeCard({ anime, depth, onDecide, labels, blurb = false, highlight }, ref) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [exit, setExit] = useState(null); // 'left' | 'right' once it's flying away
  const [showSynopsis, setShowSynopsis] = useState(false);
  const start = useRef(null);
  const done = useRef(false);

  function swipe(dir) {
    if (done.current) return;
    done.current = true;
    setDragging(false);
    setExit(dir);
    setTimeout(() => onDecide(anime.id, dir === 'right' ? 'keep' : 'nope'), EXIT_MS);
  }
  useImperativeHandle(ref, () => ({ swipe }));

  // ---- drag handling (mouse + touch via pointer events) ----
  function onPointerDown(e) {
    if (depth !== 0 || done.current || e.button > 0 || e.target.closest('a, .title-toggle')) return;
    start.current = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  }
  function onPointerMove(e) {
    const s = start.current;
    if (!s) return;
    const x = e.clientX - s.x;
    const y = e.clientY - s.y;
    if (Math.abs(x) > 6 || Math.abs(y) > 6) s.moved = true;
    setOffset({ x, y: y * 0.25 });
  }
  function onPointerUp(e) {
    const s = start.current;
    start.current = null;
    if (!s) return;
    const x = e.clientX - s.x;
    const speed = Math.abs(x) / (performance.now() - s.t);
    if (Math.abs(x) > SWIPE_DISTANCE || (speed > FLICK_SPEED && Math.abs(x) > 40)) {
      swipe(x > 0 ? 'right' : 'left');
    } else {
      setDragging(false);
      setOffset({ x: 0, y: 0 });
      if (!s.moved) setShowSynopsis(v => !v); // a tap, not a drag
    }
  }
  function onPointerCancel() {
    start.current = null;
    setDragging(false);
    setOffset({ x: 0, y: 0 });
  }

  // ---- visuals ----
  let transform;
  if (exit) {
    const dir = exit === 'right' ? 1 : -1;
    transform = `translate(${dir * (window.innerWidth * 0.7 + 200)}px, ${offset.y}px) rotate(${dir * 28}deg)`;
  } else if (depth === 0) {
    transform = `translate(${offset.x}px, ${offset.y}px) rotate(${offset.x / 16}deg)`;
  } else {
    transform = `translateY(${depth * 14}px) scale(${1 - depth * 0.05})`;
  }
  const lean = exit ? (exit === 'right' ? 1 : -1) : Math.max(-1, Math.min(1, offset.x / SWIPE_DISTANCE));

  const fullTitle = useDisplayTitle()(anime);
  const season = anime.start_season ? `${SEASONS[anime.start_season.season] || ''} ${anime.start_season.year}`.trim() : null;
  const eps = anime.num_episodes ? `${anime.num_episodes} ep${anime.num_episodes === 1 ? '' : 's'}` : null;
  const allGenres = (anime.genres || []).map(g => g.name);
  const hl = new Set(highlight || []);
  const genres = [...allGenres.filter(g => hl.has(g)), ...allGenres.filter(g => !hl.has(g))].slice(0, blurb ? 5 : 4);
  const short = blurb ? shortSynopsis(anime.synopsis) : '';
  const studios = (anime.studios || []).map(s => s.name).join(', ');

  return (
    <div
      className={`card ${blurb ? 'with-blurb' : ''} ${depth === 0 ? 'top' : ''} ${dragging ? 'dragging' : ''} ${showSynopsis ? 'show-synopsis' : ''}`}
      style={{
        transform,
        zIndex: 10 - depth,
        backgroundImage: poster(anime) ? `url("${poster(anime)}")` : undefined,
        opacity: exit ? 0 : 1,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      <div className="stamp keep" style={{ opacity: Math.max(0, lean) }}>{labels?.keep || 'KEEP'}</div>
      <div className="stamp nope" style={{ opacity: Math.max(0, -lean) }}>{labels?.nope || 'NOPE'}</div>
      <div className="shade" />
      {depth === 0 && <span className="synopsis-tag" aria-hidden="true">ⓘ Tap for synopsis</span>}
      <div className="info">
        <Title as="h2" anime={anime} />
        <div className="chips">
          {anime.mean != null && <span className="chip score">★ {anime.mean.toFixed(2)}</span>}
          {anime.media_type && <span className="chip">{TYPES[anime.media_type] || anime.media_type.toUpperCase()}</span>}
          {eps && <span className="chip">{eps}</span>}
          {season && <span className="chip">{season}</span>}
          {genres.map(g => <span className={`chip ${hl.has(g) ? 'match' : ''}`} key={g}>{g}</span>)}
        </div>
        {blurb && (
          <p className="blurb">
            {short || 'No synopsis available.'}
            {short && <span className="more"> Tap for more</span>}
          </p>
        )}
      </div>
      <div className="synopsis">
        <h3>{fullTitle}</h3>
        {studios && <p className="muted small">{studios}</p>}
        <p>{anime.synopsis || 'No synopsis available.'}</p>
        <a href={`https://myanimelist.net/anime/${anime.id}`} target="_blank" rel="noreferrer">Open on MyAnimeList ↗</a>
      </div>
    </div>
  );
});

export default SwipeCard;
