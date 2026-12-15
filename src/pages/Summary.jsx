import { useState } from 'react';
import { applyChanges, poster } from '../api.js';
import Title, { TitleToggle, useDisplayTitle } from '../components/Title.jsx';
import './results.css';
import './Summary.css';

export default function Summary({ user, items, decisions, canEdit, onToggle, onBack, onReset, onApplied, toast }) {
  const displayTitle = useDisplayTitle();
  const [mode, setMode] = useState('delete');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  const keep = items.filter(a => decisions[a.id] === 'keep');
  const nope = items.filter(a => decisions[a.id] === 'nope');
  const undecided = items.length - keep.length - nope.length;

  async function apply() {
    if (!nope.length) return;
    const action = mode === 'delete' ? 'REMOVE them from your list' : 'mark them as Dropped';
    if (!confirm(`This will ${action} on MyAnimeList (${nope.length} anime). Continue?`)) return;
    setBusy(true);
    setStatus(`Updating ${nope.length} anime… this takes a moment.`);
    try {
      const { results } = await applyChanges(nope.map(a => a.id), mode);
      const ok = results.filter(r => r.ok).map(r => r.id);
      const failed = results.length - ok.length;
      setStatus(failed ? `Updated ${ok.length}, ${failed} failed — try again for the rest.` : `Done! Updated ${ok.length} anime on MyAnimeList.`);
      onApplied(ok);
    } catch (err) {
      setStatus(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function copyDiscards() {
    try {
      await navigator.clipboard.writeText(nope.map(displayTitle).join('\n'));
      toast('Discard list copied.');
    } catch {
      toast('Could not access the clipboard.');
    }
  }

  function download() {
    const pick = list => list.map(a => ({ id: a.id, title: a.title, url: `https://myanimelist.net/anime/${a.id}` }));
    const blob = new Blob([JSON.stringify({ user, keep: pick(keep), discard: pick(nope) }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `mal-swipe-${user}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <section className="screen summary-screen">
      <div className="summary">
        <div className="results-head">
          <h2>Results</h2>
          <TitleToggle />
        </div>
        <p className="muted">
          {keep.length} kept · {nope.length} discarded{undecided ? ` · ${undecided} not sorted yet` : ''}
        </p>

        <div className="columns">
          <Column title="Keep" className="keep-text" list={keep} onToggle={onToggle} />
          <Column title="Discard" className="nope-text" list={nope} onToggle={onToggle} />
        </div>
        <p className="muted small">Click an item to move it to the other column. Click a shortened title to see it in full.</p>

        {canEdit ? (
          <div className="apply">
            <label>
              Discarded anime should be{' '}
              <select value={mode} onChange={e => setMode(e.target.value)} disabled={busy}>
                <option value="delete">removed from my list</option>
                <option value="dropped">marked as Dropped</option>
              </select>
            </label>
            <button className="btn btn-danger" onClick={apply} disabled={busy || !nope.length}>
              {busy ? 'Applying…' : 'Apply to MyAnimeList'}
            </button>
            {status && <p className="muted small">{status}</p>}
          </div>
        ) : (
          <p className="muted small">Read-only mode: log in with MyAnimeList to apply changes. You can still export your results.</p>
        )}

        <div className="row">
          <button className="btn" onClick={onBack}>{undecided ? 'Keep swiping' : 'Back'}</button>
          <button className="btn" onClick={copyDiscards} disabled={!nope.length}>Copy discard list</button>
          <button className="btn" onClick={download}>Download JSON</button>
          <button className="btn" onClick={() => confirm('Clear all your swipes and start over?') && onReset()}>Start over</button>
        </div>
      </div>
    </section>
  );
}

function Column({ title, className, list, onToggle }) {
  return (
    <div className="col">
      <h3 className={className}>{title} <span className="muted">{list.length}</span></h3>
      <ul className="list">
        {list.map(a => (
          <li key={a.id} onClick={() => onToggle(a.id)} title="Move to the other column">
            <img src={poster(a)} alt="" loading="lazy" />
            <Title anime={a} />
          </li>
        ))}
        {!list.length && <li className="muted small">Nothing here yet.</li>}
      </ul>
    </div>
  );
}
