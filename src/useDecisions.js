import { useCallback, useEffect, useState } from 'react';

/**
 * Keep/discard decisions for one user, saved in localStorage so a long list
 * can be finished across several sittings.
 *   decisions: { [animeId]: 'keep' | 'nope' }
 *   history:   animeIds in the order they were decided (for undo)
 *   meta:      any extra data the caller wants saved alongside (e.g. chosen genres)
 * `namespace` keeps separate sets of decisions per feature (cleanup vs. picking).
 */
export function useDecisions(username, namespace = '') {
  const key = username ? `malswipe:${namespace ? namespace + ':' : ''}${username.toLowerCase()}` : null;
  // `key` records which user the state belongs to, so we never save one user's
  // (or the empty initial) state under another user's key.
  const [state, setState] = useState({ key: null, decisions: {}, history: [], meta: null });

  // Load saved progress when the user changes.
  useEffect(() => {
    if (!key) return;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* unavailable or corrupt */ }
    setState({ key, decisions: saved?.decisions || {}, history: saved?.history || [], meta: saved?.meta ?? null });
  }, [key]);

  // Save on every change.
  useEffect(() => {
    if (!key || state.key !== key) return;
    const { decisions, history, meta } = state;
    try { localStorage.setItem(key, JSON.stringify(meta == null ? { decisions, history } : { decisions, history, meta })); } catch { /* unavailable */ }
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

  const setMeta = useCallback((meta) => setState(s => ({ ...s, meta })), []);

  return {
    decisions: state.decisions, history: state.history, meta: state.meta, ready: state.key === key,
    decide, undo, toggle, forget, reset, setMeta,
  };
}
