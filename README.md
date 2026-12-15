# MAL Swipe

Swipe through your MyAnimeList **Plan to Watch** list, Tinder-style. It has two modes:

- **Find my next watch:** pick the genres you're in the mood for, swipe through the matching anime that
  have finished airing, and get a shortlist of what to watch next.
- **Clean up my list:** swipe right to keep and left to discard, then apply the discards on MyAnimeList
  (remove them from your list, or mark them as Dropped).

It also has light and dark mode, looping background music with a song picker and volume control, and
works without logging in for public lists (read-only).

React + Vite frontend, tiny zero-dependency Node backend (MAL's API needs OAuth and doesn't allow
direct browser calls, so the server handles login and proxies requests).

![MAL Swipe demo: swiping through anime cards](docs/mal%20swiper%20showcase.gif)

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

After loading your list, pick a mode:

Use the **JP / EN** switch (on the swipe and results screens) to show Japanese or English titles; English
falls back to the Japanese title when MAL has none. Long titles are shortened with "..." click one to see it in full.
**Music:** pick a background song from the ♪ dropdown (top bar), hover the speaker icon next to it to open the volume slider (click the icon to mute).
Songs loop seamlessly. Add your own by dropping audio files into `public/music/` (they appear in the dropdown
automatically; run `npm run build` again for the production server). Browsers only allow sound after your first
click or key press, so the music starts then. A pop sound plays each time a new anime comes up while swiping
(`public/sounds/Bubble_Pop.wav`). It isn't affected by the volume slider, so you hear it even with quiet music; muting turns it off.

The ☀ / ☾ button switches between light and dark mode (it starts with your system setting and remembers your choice).

### Find my next watch
- Only anime that have **finished airing** are included (still-airing and upcoming shows are left out).
- Choose one or more genres (match **any** or **all** of them). Counts show how many anime on your list have each genre.
- Swipe through every matching anime: right = want to watch, left = skip. Each card shows a short synopsis; tap for the full one.
- The **Shortlist** shows everything you swiped right on, with covers and names (click one to open it on MAL, ✕ to remove it).
- Nothing is changed on MAL in this mode. Picking the same genres again resumes; picking different genres starts a fresh shortlist.

### Clean up my list
- **Drag** a card, press **← / →**, or use the buttons. **Backspace** (or the ↶ button) undoes.
- **Tap** a card to read its synopsis.
- Progress is saved in your browser, so you can stop and come back later.
- **Review** shows both piles; click an item to move it to the other pile.
- **Apply to MyAnimeList** asks for confirmation, then removes (or drops) the discards.
- No login? Enter any username to sort a public list read-only, then export the results.

## Files

- `server.js` — OAuth (PKCE) login, MAL API proxy, serves the production build
- `src/App.jsx` — screens and data loading
- `src/pages/` — one file per screen:
  - `Login.jsx` — MAL login or public username
  - `Home.jsx` — mode picker
  - `SwipeScreen.jsx` — card stack, buttons, keyboard shortcuts
  - `Summary.jsx` — clean-up results, apply to MAL, export
  - `GenrePicker.jsx` — genre selection for "find my next watch"
  - `PickResults.jsx` — shortlist grid
- `src/components/` — pieces used by the pages:
  - `SwipeCard.jsx` — draggable card + swipe physics
  - `SoundControls.jsx` — song picker + volume/mute
  - `SiteIcon.jsx` — top-left icon (button back to the menu)
  - `Theme.jsx` — light/dark mode toggle
  - `Title.jsx` — JP/EN title setting and click-to-expand titles
- Styles: `src/global.css` holds the theme colours, base styles, buttons and anything shared;
  every page and component imports its own `.css` file with the same name
  (`src/pages/results.css` is shared by the two results pages).
- `src/audio.js` — background music (seamless loops) and sound effects
- `src/useDecisions.js` — keep/discard state, undo, saved to localStorage (one set per mode)
