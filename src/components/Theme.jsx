import { useEffect, useState } from 'react';

// Light / dark mode. The saved choice (or the system setting) is applied in index.html before
// React loads, so the page never flashes the wrong colours.
const STORAGE_KEY = 'malswipe:theme';

const current = () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';

/** Sun / moon button that switches between light and dark mode. */
export default function ThemeToggle({ floating = false }) {
  const [theme, setTheme] = useState(current);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(STORAGE_KEY, theme); } catch { /* unavailable */ }
  }, [theme]);

  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      className={`icon-btn ${floating ? 'theme-float' : ''}`}
      onClick={() => setTheme(next)}
      title={`Switch to ${next} mode`}
      aria-label={`Switch to ${next} mode`}
    >
      {theme === 'dark' ? '☀' : '☾'}
    </button>
  );
}
