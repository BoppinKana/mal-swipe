# MAL Swipe

Tinder-style sorter for your MyAnimeList **Plan to Watch** list. Swipe right to keep, left to discard,
then apply the discards to MAL (remove from list, or mark as Dropped).

React + Vite frontend, tiny zero-dependency Node backend (MAL's API needs OAuth and doesn't allow
direct browser calls, so the server handles login and proxies requests).

## Setup

1. **Register an API client** at <https://myanimelist.net/apiconfig> → *Create ID*
   - App Type: **other** (no client secret needed) — or *web* if you'll host it publicly
   - App Redirect URL: `http://localhost:5173/auth/callback`
   - Fill in the remaining fields with anything sensible.
2. Copy `.env.example` to `.env` and paste your **Client ID** (and secret if you have one).
3. Install and run:
   ```sh
   npm install
   npm run dev
   ```
4. Open <http://localhost:5173>.

## Production build

```sh
npm run build
npm start   # serves dist/ + API on http://localhost:3000
```
Set `BASE_URL=http://localhost:3000` (or your real domain) in `.env`, and update the redirect URL in
your MAL app settings to `<BASE_URL>/auth/callback`.

## Using it

- **Drag** a card, press **← / →**, or use the buttons. **Backspace** (or the ↶ button) undoes.
- **Tap** a card to read its synopsis.
- Progress is saved in your browser, so you can stop and come back later.
- **Review** shows both piles; click an item to move it to the other pile.
- **Apply to MyAnimeList** asks for confirmation, then removes (or drops) the discards.
- No login? Enter any username to sort a public list read-only, then export the results.

## Files

- `server.js` — OAuth (PKCE) login, MAL API proxy, serves the production build
- `src/App.jsx` — screens and data loading
- `src/components/SwipeCard.jsx` — draggable card + swipe physics
- `src/components/SwipeScreen.jsx` — card stack, buttons, keyboard shortcuts
- `src/components/Summary.jsx` — results, apply to MAL, export
- `src/useDecisions.js` — keep/discard state, undo, saved to localStorage
