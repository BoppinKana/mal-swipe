import { useCallback, useEffect, useState } from 'react';

/**
 * Keep/discard decisions for one user, saved in localStorage so a long list
 * can be finished across several sittings.
 *   decisions: { [animeId]: 'keep' | 'nope' }
 *   history:   animeIds in the order they were decided (for undo)
 */
export function useDecisions(username) {
  const key = username ? `malswipe:${username.toLowerCase()}` : null;
  // `key` records which user the state belongs to, so we never save one user's
  // (or the empty initial) state under another user's key.
  const [state, setState] = useState({ key: null, decisions: {}, history: [] });

  // Load saved progress when the user changes.
  useEffect(() => {
    if (!key) return;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* unavailable or corrupt */ }
    setState({ key, decisions: saved?.decisions || {}, history: saved?.history || [] });
  }, [key]);

  // Save on every change.
  useEffect(() => {
    if (!key || state.key !== key) return;
    const { decisions, history } = state;
    try { localStorage.setItem(key, JSON.stringify({ decisions, history })); } catch { /* unavailable */ }
  }, [key, state]);

  const decide = useCallback((id, choice) => setState(s => ({
    ...s,
    decisions: { ...s.decisions, [id]: choice },
    history: [...s.history.filter(h => h !== id), id],
  })), []);

  const undo = useCallback(() => setState(s => {
    if (!s.history.length) return s;
    const last = s.history[s.history.length - 1];
    const { [last]: _, ...decisions } = s.decisions;
    return { ...s, decisions, history: s.history.slice(0, -1) };
  }), []);

  const toggle = useCallback((id) => setState(s => ({
    ...s,
    decisions: { ...s.decisions, [id]: s.decisions[id] === 'keep' ? 'nope' : 'keep' },
  })), []);

  /** Forget anime (e.g. after they were removed from the MAL list). */
  const forget = useCallback((ids) => setState(s => {
    const drop = new Set(ids);
    const decisions = Object.fromEntries(Object.entries(s.decisions).filter(([id]) => !drop.has(Number(id))));
    return { ...s, decisions, history: s.history.filter(h => !drop.has(h)) };
  }), []);

  const reset = useCallback(() => setState(s => ({ ...s, decisions: {}, history: [] })), []);

  return { decisions: state.decisions, history: state.history, ready: state.key === key, decide, undo, toggle, forget, reset };
}
