// Background music + sound effects, played through the Web Audio API.
// Web Audio (rather than <audio loop>) is used because it loops seamlessly: songs made as perfect
// loops have no gap or click at the loop point.
//
// Browsers only allow sound after the user has clicked or pressed a key, so playback starts on the
// first interaction with the page.

const KEYS = { song: 'malswipe:song', volume: 'malswipe:volume', muted: 'malswipe:muted' };
const SFX = { pop: '/sounds/Bubble_Pop.wav' };
// Sound effects don't follow the music volume (so they stay audible with quiet music), only mute.
// They're boosted and then run through a limiter, which makes them louder without distorting.
const SFX_BOOST = 0.2;
// Music is played at this fraction of full volume when the slider is at max, so it stays background-level.
const MUSIC_MAX = 0.6;
const SFX_START = { pop: 0.12 }; // seconds of silence at the start of the file to skip, so it plays instantly

const saved = (key, fallback) => {
  try { const v = localStorage.getItem(key); return v === null ? fallback : v; } catch { return fallback; }
};
const save = (key, value) => { try { localStorage.setItem(key, String(value)); } catch { /* unavailable */ } };

let state = {
  songs: [],                                  // [{ file, name }]
  song: saved(KEYS.song, null),               // file URL, '' = music off, null = not chosen yet
  volume: Math.min(1, Math.max(0, Number(saved(KEYS.volume, 0.5)) || 0)),
  muted: saved(KEYS.muted, 'false') === 'true',
  loading: false,
};
const listeners = new Set();
function set(patch) {
  state = { ...state, ...patch };
  listeners.forEach(fn => fn());
}
export const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const getState = () => state;

// ---- audio graph ----
//   music → master gain (volume slider × MUSIC_MAX / mute) → speakers
//   effects → sfx gain (boost) → limiter → speakers
let ctx, master, sfxOut;
function context() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = level();
    master.connect(ctx.destination);

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.1;
    limiter.connect(ctx.destination);
    sfxOut = ctx.createGain();
    sfxOut.gain.value = SFX_BOOST;
    sfxOut.connect(limiter);
  }
  return ctx;
}
const level = () => (state.muted ? 0 : state.volume * MUSIC_MAX);
function applyLevel() {
  if (master) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.03);
}

async function decode(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Could not load ${url} (${r.status})`);
  return context().decodeAudioData(await r.arrayBuffer());
}

// ---- music ----
let current = null; // playing AudioBufferSourceNode
let startedAt = 0;  // context time at which the current song's position was 0
let loadId = 0;     // ignores a slow load once another song has been picked

// Where the song was when the page was left (logging in goes to MyAnimeList and back),
// so it carries on from the same spot instead of starting over.
const POSITION_KEY = 'malswipe:music-position';
function position() {
  if (!current) return 0;
  return Math.max(0, ctx.currentTime - startedAt) % current.buffer.duration;
}
function savePosition() {
  try {
    sessionStorage.setItem(POSITION_KEY, JSON.stringify({ song: state.song, at: position() }));
  } catch { /* unavailable */ }
}
function savedPosition(song) {
  try {
    const p = JSON.parse(sessionStorage.getItem(POSITION_KEY));
    return p && p.song === song && Number.isFinite(p.at) ? p.at : 0;
  } catch { return 0; }
}

async function playSong(file, offset = 0) {
  const id = ++loadId;
  if (current) {
    current.stop();
    current.disconnect();
    current = null;
  }
  if (!file) return set({ loading: false });
  set({ loading: true });
  try {
    const buffer = await decode(file); // only the playing song is kept in memory
    if (id !== loadId) return;
    const source = context().createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(master);
    const at = offset % buffer.duration;
    source.start(0, at);
    startedAt = ctx.currentTime - at;
    current = source;
  } catch (err) {
    console.warn(err);
  } finally {
    if (id === loadId) set({ loading: false });
  }
}

export function selectSong(file) {
  set({ song: file });
  save(KEYS.song, file);
  playSong(file);
}

export function setVolume(volume) {
  set({ volume, muted: volume === 0 ? state.muted : false });
  save(KEYS.volume, volume);
  save(KEYS.muted, state.muted);
  applyLevel();
}

export function toggleMute() {
  // Unmuting at volume 0 would stay silent, so bring it back to a sensible level.
  if (state.muted && state.volume === 0) set({ volume: 0.5 });
  set({ muted: !state.muted });
  save(KEYS.muted, state.muted);
  save(KEYS.volume, state.volume);
  applyLevel();
}

// ---- sound effects ----
const sfxBuffers = {};
export function playSfx(name) {
  if (!ctx || state.muted) return;
  if (ctx.state !== 'running') {
    // The click that opened this screen may still be switching sound on: wait for it briefly,
    // but don't let a pop go off much later if sound never gets allowed.
    const asked = performance.now();
    ctx.resume().then(() => { if (ctx.state === 'running' && performance.now() - asked < 500) playSfx(name); });
    return;
  }
  const url = SFX[name];
  sfxBuffers[url] ??= decode(url).catch(err => { delete sfxBuffers[url]; throw err; });
  sfxBuffers[url].then(buffer => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(sfxOut);
    source.start(0, SFX_START[name] || 0);
  }).catch(err => console.warn(err));
}

// ---- start-up ----
let started = false;
export async function initAudio() {
  if (started) return;
  started = true;
  context();
  window.addEventListener('pagehide', savePosition);
  // Start (or resume) the sound on the first click / key press.
  const unlock = () => {
    ctx.resume().then(() => {
      if (ctx.state === 'running') ['pointerdown', 'keydown', 'touchend'].forEach(e => window.removeEventListener(e, unlock, true));
    });
  };
  ['pointerdown', 'keydown', 'touchend'].forEach(e => window.addEventListener(e, unlock, true));

  try {
    const { songs } = await (await fetch('/api/music')).json();
    let song = state.song;
    // First visit (or the saved song was removed): play the first song.
    if (song === null || (song && !songs.some(s => s.file === song))) song = songs[0]?.file || '';
    set({ songs, song });
    playSong(song, savedPosition(song));
  } catch (err) {
    console.warn('Could not load the music list', err);
  }
  // Load the pop sound ahead of time so the first one isn't late.
  sfxBuffers[SFX.pop] ??= decode(SFX.pop).catch(() => { delete sfxBuffers[SFX.pop]; });
}
