async function request(url, init) {
  const r = await fetch(url, init);
  const data = await r.json().catch(() => null);
  if (!r.ok) {
    if (!data && [500, 502, 503, 504].includes(r.status)) {
      // No JSON body means the request never reached server.js (Vite's proxy answered instead).
      throw new Error("Can't reach the backend server. Check the terminal running `npm run dev` for errors (e.g. missing MAL_CLIENT_ID in .env).");
    }
    throw new Error(data?.error || `Request failed (${r.status})`);
  }
  return data;
}

/** The logged-in MAL user, or null. */
export const getMe = () => request('/api/me').then(d => d.user);

/** Plan to Watch list. Pass a username to browse a public list without logging in. */
export const getPlanToWatch = (user) =>
  request('/api/plan-to-watch' + (user ? `?user=${encodeURIComponent(user)}` : ''));

/** Remove (mode "delete") or drop (mode "dropped") the given anime ids on MAL. */
export const applyChanges = (ids, mode) =>
  request('/api/apply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids, mode }),
  });

/** Log out without leaving the page. */
export const logout = () => request('/api/logout', { method: 'POST' });
export const loginUrl = '/auth/login';

// ---- display helpers ----
export const poster = (a) => a.main_picture?.large || a.main_picture?.medium || '';
export const englishTitle = (a) => {
  const en = a.alternative_titles?.en;
  return en && en !== a.title ? en : '';
};

/** Has the anime finished airing? (MAL status: finished_airing / currently_airing / not_yet_aired) */
export const isFinished = (a) => a.status === 'finished_airing';

/** All genre names of an anime. */
export const genreNames = (a) => (a.genres || []).map(g => g.name);

/** Does the anime have any (or, with matchAll, every) one of the given genres? No genres = everything. */
export function matchesGenres(a, genres, matchAll) {
  if (!genres?.length) return true;
  const has = new Set(genreNames(a));
  return matchAll ? genres.every(g => has.has(g)) : genres.some(g => has.has(g));
}

/** A few sentences of the synopsis, cut at a sentence or word boundary. */
export function shortSynopsis(text, max = 240) {
  if (!text) return '';
  const clean = text
    .replace(/\s*\[Written by MAL Rewrite\]\s*$/i, '')
    .replace(/\s*\((Source|Sources):[^)]*\)\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const sentence = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  if (sentence > max * 0.5) return cut.slice(0, sentence + 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:\s]+$/, '') + '…';
}
