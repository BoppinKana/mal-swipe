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

export const logoutUrl = '/auth/logout';
export const loginUrl = '/auth/login';

// ---- display helpers ----
export const poster = (a) => a.main_picture?.large || a.main_picture?.medium || '';
export const englishTitle = (a) => {
  const en = a.alternative_titles?.en;
  return en && en !== a.title ? en : '';
};
