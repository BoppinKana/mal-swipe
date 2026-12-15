import { useCallback, useEffect, useMemo, useState } from 'react';
import { getMe, getPlanToWatch, isFinished, logout, matchesGenres } from './api.js';
import { useDecisions } from './useDecisions.js';
import Login from './pages/Login.jsx';
import SwipeScreen from './pages/SwipeScreen.jsx';
import Summary from './pages/Summary.jsx';
import Home from './pages/Home.jsx';
import GenrePicker from './pages/GenrePicker.jsx';
import PickResults from './pages/PickResults.jsx';
import ThemeToggle from './components/Theme.jsx';
import SoundControls from './components/SoundControls.jsx';
import SiteIcon from './components/SiteIcon.jsx';
import './App.css';

const PICK_TEXT = {
  modeLabel: 'Finding your next watch',
  keepStamp: 'WATCH', nopeStamp: 'SKIP', keep: 'Want to watch', nope: 'Skip',
  review: 'Shortlist', results: 'See my shortlist', showKept: true,
  done: n => `You've gone through all ${n} matching anime.`,
  empty: 'Nothing on your list matches those genres.',
  hint: 'Swipe right to add to your shortlist, left to skip. Tap a card for the full synopsis.',
};

const sameSelection = (a, b) =>
  !!a && !!b && !!a.matchAll === !!b.matchAll &&
  [...a.genres].sort().join('|') === [...b.genres].sort().join('|');

const OAUTH_ERRORS = {
  access_denied: 'You declined access on MyAnimeList.',
  state_mismatch: 'Login expired or was interrupted — please try again.',
};

export default function App() {
  // 'loading' | 'login' | 'home' | 'swipe' | 'summary' | 'pick-genres' | 'pick-swipe' | 'pick-results'
  const [screen, setScreen] = useState('loading');
  const [error, setError] = useState('');
  const [list, setList] = useState(null); // { user, canEdit, items }
  const [me, setMe] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const { decisions, history, ready, decide, undo, toggle, forget, reset } = useDecisions(list?.user);
  // "Find my next watch" mode: its own swipes, plus the chosen genres saved as meta.
  const pick = useDecisions(list?.user, 'pick');
  // Only anime that have finished airing, so every suggestion can be watched start to finish now.
  const finishedItems = useMemo(() => (list ? list.items.filter(isFinished) : []), [list]);
  const pickItems = useMemo(
    () => (pick.meta ? finishedItems.filter(a => matchesGenres(a, pick.meta.genres, pick.meta.matchAll)) : []),
    [finishedItems, pick.meta],
  );
  const pickedCount = pickItems.filter(a => pick.decisions[a.id] === 'keep').length;

  function startPick(selection) {
    // Same genres as last time: resume. Different genres: fresh shortlist.
    if (!sameSelection(selection, pick.meta)) {
      pick.reset();
      pick.setMeta(selection);
    }
    setScreen('pick-swipe');
  }

  const toast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(m => (m === msg ? '' : m)), 2500);
  }, []);

  const load = useCallback(async (guestName) => {
    setScreen('loading');
    setError('');
    try {
      setList(await getPlanToWatch(guestName));
      setScreen('home');
    } catch (err) {
      setError(err.message);
      setScreen('login');
    }
  }, []);

  // On startup: show OAuth errors from the redirect, then load the list if already logged in.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.has('error')) {
      setError(OAUTH_ERRORS[params.get('error')] || `Login failed: ${params.get('error')}`);
      window.history.replaceState(null, '', '/');
    }
    getMe()
      .then(user => {
        setMe(user);
        if (user) load();
        else setScreen('login');
      })
      .catch(() => {
        setError('Could not reach the server. Is it running?');
        setScreen('login');
      });
  }, [load]);

  // Log out in place (no page reload), so the background music keeps playing.
  async function onLogout() {
    try {
      await logout();
    } catch (err) {
      toast(err.message);
      return;
    }
    setMe(null);
    setList(null);
    setError('');
    setScreen('login');
  }

  function onApplied(ids) {
    const done = new Set(ids);
    setList(l => ({ ...l, items: l.items.filter(a => !done.has(a.id)) }));
    forget(ids);
    pick.forget(ids);
    if (ids.length) toast(`Updated ${ids.length} anime on MyAnimeList.`);
  }

  let content;
  // No MAL login means a public list opened by username: its 'log out' just picks another user.
  const user = me ?? { name: list?.user, guest: true };
  if (screen === 'loading' || (list && (!ready || !pick.ready))) {
    content = (
      <section className="screen">
        <div className="spinner" />
        <p className="muted">Fetching your Plan to Watch list…</p>
      </section>
    );
  } else if (screen === 'login') {
    content = <Login error={error} onGuest={load} />;
  } else if (screen === 'home') {
    content = (
      <Home
        onLogout={onLogout}
        user={user}
        items={list.items}
        finished={finishedItems}
        sorted={list.items.filter(a => decisions[a.id]).length}
        picked={pickedCount}
        onCleanup={() => setScreen('swipe')}
        onPick={() => setScreen(pick.meta ? 'pick-results' : 'pick-genres')}
      />
    );
  } else if (screen === 'pick-genres') {
    content = (
      <GenrePicker
        items={finishedItems}
        hiddenCount={list.items.length - finishedItems.length}
        initial={pick.meta}
        onStart={startPick}
        onMenu={() => setScreen('home')}
      />
    );
  } else if (screen === 'pick-swipe') {
    content = (
      <SwipeScreen
        onLogout={onLogout}
        user={user}
        items={pickItems}
        decisions={pick.decisions}
        history={pick.history}
        onDecide={pick.decide}
        onUndo={pick.undo}
        onReview={() => setScreen('pick-results')}
        onMenu={() => setScreen('home')}
        text={PICK_TEXT}
        blurb
        highlight={pick.meta?.genres}
        subtitle={pick.meta?.genres.join(pick.meta.matchAll ? ' + ' : ' / ')}
      />
    );
  } else if (screen === 'pick-results') {
    content = (
      <PickResults
        items={pickItems}
        decisions={pick.decisions}
        history={pick.history}
        selection={pick.meta}
        onRemove={pick.toggle}
        onBack={() => setScreen('pick-swipe')}
        onGenres={() => setScreen('pick-genres')}
        onRestart={() => { pick.reset(); setScreen('pick-swipe'); }}
        onMenu={() => setScreen('home')}
        toast={toast}
      />
    );
  } else if (screen === 'swipe') {
    content = (
      <SwipeScreen
        onLogout={onLogout}
        user={user}
        items={list.items}
        decisions={decisions}
        history={history}
        onDecide={decide}
        onUndo={undo}
        onReview={() => setScreen('summary')}
        onMenu={() => setScreen('home')}
      />
    );
  } else {
    content = (
      <Summary
        user={list.user}
        items={list.items}
        decisions={decisions}
        canEdit={list.canEdit}
        onToggle={toggle}
        onBack={() => setScreen('swipe')}
        onReset={() => { reset(); setScreen('swipe'); }}
        onApplied={onApplied}
        toast={toast}
      />
    );
  }

  return (
    <>
      {content}
      {/* Swipe screens have these in their nav bar; everywhere else they float in the corners,
          in the same places: icon + music top-left, theme top-right. */}
      {screen !== 'swipe' && screen !== 'pick-swipe' && (
        <>
          <div className="float-left">
            {/* Back to the menu from any screen past it. */}
            <SiteIcon onClick={list && screen !== 'home' && screen !== 'loading' ? () => setScreen('home') : undefined} />
            <SoundControls />
          </div>
          <div className="float-controls">
            <ThemeToggle />
          </div>
        </>
      )}
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </>
  );
}
