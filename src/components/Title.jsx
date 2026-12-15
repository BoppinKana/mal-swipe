import { createContext, useContext, useEffect, useState } from 'react';
import { englishTitle } from '../api.js';
import './Title.css';

export const TITLE_MAX = 40; // characters shown before a title is cut off with "..."

// ---- which name to show: 'jp' (MAL's main, romanized Japanese title) or 'en' ----
const STORAGE_KEY = 'malswipe:title-lang';
const TitleLangContext = createContext({ lang: 'jp', setLang: () => {} });

export function TitleLangProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'jp'; } catch { return 'jp'; }
  });
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* unavailable */ }
  }, [lang]);
  return <TitleLangContext.Provider value={{ lang, setLang }}>{children}</TitleLangContext.Provider>;
}

/** Returns a function giving an anime's name in the chosen language (English falls back to the main title). */
export function useDisplayTitle() {
  const { lang } = useContext(TitleLangContext);
  return a => (lang === 'en' && englishTitle(a)) || a.title;
}

/** JP / EN switch. */
export function TitleToggle() {
  const { lang, setLang } = useContext(TitleLangContext);
  return (
    <div className="title-lang" role="radiogroup" aria-label="Title language">
      <button role="radio" aria-checked={lang === 'jp'} className={lang === 'jp' ? 'on' : ''}
        onClick={() => setLang('jp')} title="Show Japanese titles">JP</button>
      <button role="radio" aria-checked={lang === 'en'} className={lang === 'en' ? 'on' : ''}
        onClick={() => setLang('en')} title="Show English titles when MyAnimeList has one">EN</button>
    </div>
  );
}

/** An anime's title, cut to `max` characters with "..."; click to show it in full. */
export default function Title({ anime, max = TITLE_MAX, as: Tag = 'span', className = '' }) {
  const text = useDisplayTitle()(anime);
  const [open, setOpen] = useState(false);
  if (text.length <= max) return <Tag className={className}>{text}</Tag>;

  const toggle = e => { e.preventDefault(); e.stopPropagation(); setOpen(o => !o); };
  return (
    <Tag
      className={`${className} title-toggle`}
      role="button"
      tabIndex={0}
      aria-expanded={open}
      title={open ? 'Click to shorten' : text}
      onClick={toggle}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') toggle(e); }}
    >
      {open ? text : text.slice(0, max).trimEnd() + '...'}
    </Tag>
  );
}
