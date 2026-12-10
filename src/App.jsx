import { useCallback, useEffect, useState } from 'react';
import { getMe, getPlanToWatch } from './api.js';
import { useDecisions } from './useDecisions.js';
import Login from './components/Login.jsx';
import SwipeScreen from './components/SwipeScreen.jsx';
import Summary from './components/Summary.jsx';

const OAUTH_ERRORS = {
  access_denied: 'You declined access on MyAnimeList.',
  state_mismatch: 'Login expired or was interrupted — please try again.',
};

export default function App() {
  // 'loading' | 'login' | 'swipe' | 'summary'
  const [screen, setScreen] = useState('loading');
  const [error, setError] = useState('');
  const [list, setList] = useState(null); // { user, canEdit, items }
  const [me, setMe] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const { decisions, history, ready, decide, undo, toggle, forget, reset } = useDecisions(list?.user);

  const toast = useCallback((msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(m => (m === msg ? '' : m)), 2500);
  }, []);

  const load = useCallback(async (guestName) => {
    setScreen('loading');
    setError('');
    try {
      setList(await getPlanToWatch(guestName));
      setScreen('swipe');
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

  function onApplied(ids) {
    const done = new Set(ids);
    setList(l => ({ ...l, items: l.items.filter(a => !done.has(a.id)) }));
    forget(ids);
    if (ids.length) toast(`Updated ${ids.length} anime on MyAnimeList.`);
  }

  let content;
  if (screen === 'loading' || (list && !ready)) {
    content = (
      <section className="screen">
        <div className="spinner" />
        <p className="muted">Fetching your Plan to Watch list…</p>
      </section>
    );
  } else if (screen === 'login') {
    content = <Login error={error} onGuest={load} />;
  } else if (screen === 'swipe') {
    content = (
      <SwipeScreen
        user={me ?? { name: list.user }}
        items={list.items}
        decisions={decisions}
        history={history}
        onDecide={decide}
        onUndo={undo}
        onReview={() => setScreen('summary')}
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
      {toastMsg && <div className="toast">{toastMsg}</div>}
    </>
  );
}
