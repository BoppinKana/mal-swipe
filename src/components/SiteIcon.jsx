import './SiteIcon.css';

/** The little Milim icon in the top-left corner. With onClick it's a button (back to the menu). */
export default function SiteIcon({ onClick, title = 'Menu' }) {
  const img = <img className="site-icon" src="/images/milim%20icon.png" alt="" draggable="false" />;
  if (!onClick) return img;
  return (
    <button className="site-icon-btn" onClick={onClick} title={title} aria-label={title}>
      {img}
    </button>
  );
}
