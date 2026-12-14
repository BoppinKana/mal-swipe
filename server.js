// MAL Swipe — tiny zero-dependency backend.
// Handles MyAnimeList OAuth (PKCE) and proxies the API (MAL doesn't allow browser CORS calls).
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
try { process.loadEnvFile(path.join(__dirname, '.env')); } catch { /* no .env file */ }

const PORT = Number(process.env.PORT || 3000);
const CLIENT_ID = process.env.MAL_CLIENT_ID;
const CLIENT_SECRET = process.env.MAL_CLIENT_SECRET || '';
// Public URL the browser uses. In dev that's the Vite server (:5173), which proxies /auth and /api here.
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
const REDIRECT_URI = `${BASE_URL}/auth/callback`;
const API = 'https://api.myanimelist.net/v2';

if (!CLIENT_ID) {
  console.error('\n*** Missing MAL_CLIENT_ID. Copy .env.example to a file named .env and put your Client ID there (see README.md). ***\n');
  process.exit(1);
}

const ANIME_FIELDS = [
  'alternative_titles', 'main_picture', 'synopsis', 'mean', 'rank', 'popularity',
  'genres', 'media_type', 'num_episodes', 'start_season', 'average_episode_duration',
  'rating', 'studios', 'status', 'list_status',
].join(',');

// ---------- sessions (in-memory; fine for a personal tool) ----------
const sessions = new Map();
function getSession(req, res) {
  const sid = parseCookies(req.headers.cookie).sid;
  if (sid && sessions.has(sid)) return sessions.get(sid);
  const id = crypto.randomBytes(24).toString('hex');
  const s = { id };
  sessions.set(id, s);
  res.setHeader('Set-Cookie', `sid=${id}; HttpOnly; Path=/; SameSite=Lax; Max-Age=2592000`);
  return s;
}
function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').filter(Boolean).map(c => {
    const i = c.indexOf('=');
    return [c.slice(0, i).trim(), decodeURIComponent(c.slice(i + 1).trim())];
  }));
}

// ---------- MAL helpers ----------
async function tokenRequest(params) {
  const body = new URLSearchParams({ client_id: CLIENT_ID, ...params });
  if (CLIENT_SECRET) body.set('client_secret', CLIENT_SECRET);
  const r = await fetch('https://myanimelist.net/v1/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!r.ok) throw new Error(`Token request failed (${r.status}): ${await r.text()}`);
  const t = await r.json();
  return { access: t.access_token, refresh: t.refresh_token, expires: Date.now() + t.expires_in * 1000 };
}

async function authHeaders(session) {
  if (!session.tokens) return { 'X-MAL-CLIENT-ID': CLIENT_ID };
  if (Date.now() > session.tokens.expires - 60_000) {
    session.tokens = await tokenRequest({ grant_type: 'refresh_token', refresh_token: session.tokens.refresh });
  }
  return { Authorization: `Bearer ${session.tokens.access}` };
}

async function mal(session, url, init = {}) {
  const r = await fetch(url.startsWith('http') ? url : API + url, {
    ...init,
    headers: { ...(init.headers || {}), ...(await authHeaders(session)) },
  });
  return r;
}

async function fetchPlanToWatch(session, user) {
  const items = [];
  let next = `/users/${encodeURIComponent(user)}/animelist?status=plan_to_watch&limit=100&nsfw=true&sort=list_updated_at&fields=${ANIME_FIELDS}`;
  while (next) {
    const r = await mal(session, next);
    if (r.status === 404) throw Object.assign(new Error('User not found or list is private.'), { status: 404 });
    if (!r.ok) throw Object.assign(new Error(`MAL error ${r.status}: ${await r.text()}`), { status: r.status });
    const page = await r.json();
    for (const { node, list_status } of page.data) items.push({ ...node, list_status: list_status || node.list_status });
    next = page.paging?.next;
  }
  return items;
}

// ---------- HTTP plumbing ----------
function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}
function redirect(res, to) { res.writeHead(302, { Location: to }); res.end(); }
async function readBody(req) {
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 1e6) throw new Error('Body too large'); }
  return raw ? JSON.parse(raw) : {};
}

const MIME = { '.json': 'application/json', '.webp': 'image/webp', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.flac': 'audio/flac' };
const AUDIO_EXT = new Set(['.mp3', '.ogg', '.wav', '.m4a', '.flac']);
function serveStatic(req, res, pathname) {
  // Serves the production React build (npm run build). In dev, Vite serves the frontend instead.
  const dist = path.join(__dirname, 'dist');
  if (!fs.existsSync(dist)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('No build found. Use `npm run dev` and open http://localhost:5173, or run `npm run build` first.');
  }
  let file;
  try { file = path.normalize(path.join(dist, decodeURIComponent(pathname))); } catch { file = dist; }
  if (!file.startsWith(dist)) { res.writeHead(403); return res.end(); }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, 'index.html');
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, BASE_URL);
  const session = getSession(req, res);
  try {
    // --- OAuth ---
    if (url.pathname === '/auth/login') {
      // MAL only supports the "plain" PKCE method, so challenge === verifier.
      session.verifier = crypto.randomBytes(48).toString('base64url');
      session.state = crypto.randomBytes(16).toString('hex');
      const q = new URLSearchParams({
        response_type: 'code', client_id: CLIENT_ID, redirect_uri: REDIRECT_URI,
        code_challenge: session.verifier, code_challenge_method: 'plain', state: session.state,
      });
      return redirect(res, `https://myanimelist.net/v1/oauth2/authorize?${q}`);
    }
    if (url.pathname === '/auth/callback') {
      if (url.searchParams.get('error')) return redirect(res, '/?error=' + encodeURIComponent(url.searchParams.get('error')));
      if (!session.state || url.searchParams.get('state') !== session.state) return redirect(res, '/?error=state_mismatch');
      session.tokens = await tokenRequest({
        grant_type: 'authorization_code', code: url.searchParams.get('code'),
        redirect_uri: REDIRECT_URI, code_verifier: session.verifier,
      });
      delete session.state; delete session.verifier;
      const me = await (await mal(session, '/users/@me?fields=picture')).json();
      session.user = { name: me.name, picture: me.picture };
      return redirect(res, '/');
    }
    if (url.pathname === '/auth/logout') {
      sessions.delete(session.id);
      return redirect(res, '/');
    }

    // --- API ---
    if (url.pathname === '/api/logout' && req.method === 'POST') {
      // Used by the app so logging out doesn't reload the page (keeps the music playing).
      sessions.delete(session.id);
      return json(res, 200, { ok: true });
    }
    if (url.pathname === '/api/music') {
      // Every audio file in the music folder (public/ in dev, the build in production).
      const dir = [path.join(__dirname, 'public', 'music'), path.join(__dirname, 'dist', 'music')].find(d => fs.existsSync(d));
      const files = dir ? fs.readdirSync(dir).filter(f => AUDIO_EXT.has(path.extname(f).toLowerCase())).sort() : [];
      const songs = files.map(f => ({
        file: '/music/' + encodeURIComponent(f),
        name: f.replace(/\.[^.]+$/, '')            // extension
          .replace(/\s*\(loop(ed)?\)\s*$/i, '')    // "(Looped)"
          .replace(/(\d)_(\d\d)(?=_|$)/, '$1:$2')    // "2_23" -> "2:23"
          .replace(/_/g, ' ').trim(),
      }));
      return json(res, 200, { songs });
    }
    if (url.pathname === '/api/me') {
      return json(res, 200, { user: session.user || null });
    }
    if (url.pathname === '/api/plan-to-watch') {
      // Logged in: own list. Otherwise ?user=name works for public lists (read-only).
      const user = session.tokens ? '@me' : url.searchParams.get('user');
      if (!user) return json(res, 400, { error: 'Log in or provide ?user=' });
      const items = await fetchPlanToWatch(session, user);
      return json(res, 200, { user: session.user?.name || user, canEdit: !!session.tokens, items });
    }
    if (url.pathname === '/api/apply' && req.method === 'POST') {
      if (!session.tokens) return json(res, 401, { error: 'Log in with MyAnimeList to apply changes.' });
      const { ids = [], mode = 'delete' } = await readBody(req);
      const results = [];
      for (const id of ids) {
        if (!Number.isInteger(id)) continue;
        let r;
        if (mode === 'dropped') {
          r = await mal(session, `/anime/${id}/my_list_status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ status: 'dropped' }),
          });
        } else {
          r = await mal(session, `/anime/${id}/my_list_status`, { method: 'DELETE' });
        }
        results.push({ id, ok: r.ok || r.status === 404, status: r.status });
        await new Promise(ok => setTimeout(ok, 250)); // be gentle with MAL's rate limits
      }
      return json(res, 200, { results });
    }

    if (req.method === 'GET') return serveStatic(req, res, url.pathname);
    res.writeHead(405); res.end();
  } catch (err) {
    console.error(err);
    json(res, err.status || 500, { error: err.message });
  }
});

server.listen(PORT, () => console.log(`MAL Swipe running at ${BASE_URL}`));
