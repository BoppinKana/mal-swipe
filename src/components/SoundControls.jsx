import { useSyncExternalStore } from 'react';
import { getState, selectSong, setVolume, subscribe, toggleMute } from '../audio.js';
import './SoundControls.css';

/** Song picker + volume slider with a built-in mute button. */
export default function SoundControls() {
  const { songs, song, volume, muted, loading } = useSyncExternalStore(subscribe, getState);
  const shown = muted ? 0 : volume;
  const icon = shown === 0 ? '🔇' : shown < 0.5 ? '🔉' : '🔊';

  return (
    <div className="sound">
      <label className={`song-select ${loading ? 'loading' : ''}`} title="Background music">
        <span className="note" aria-hidden="true">♪</span>
        <select value={song ?? ''} onChange={e => { selectSong(e.target.value); e.target.blur(); }} aria-label="Background music">
          <option value="">Music off</option>
          {songs.map(s => <option key={s.file} value={s.file}>{s.name}</option>)}
        </select>
      </label>
      <div className="volume" title="Volume">
        <button className="mute" onClick={e => { toggleMute(); e.currentTarget.blur(); }} aria-pressed={muted}
          title={muted ? 'Unmute' : 'Mute'} aria-label={muted ? 'Unmute' : 'Mute'}>{icon}</button>
        <input type="range" min="0" max="1" step="0.01" value={shown} aria-label="Volume"
          style={{ '--fill': `${shown * 100}%` }}
          onChange={e => setVolume(Number(e.target.value))}
          onPointerUp={e => e.currentTarget.blur()} />
      </div>
    </div>
  );
}
