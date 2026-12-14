/** The little Milim icon shown in the top-left corner. */
export default function SiteIcon({ floating = false }) {
  return <img className={`site-icon ${floating ? 'site-icon-float' : ''}`} src="/images/milim%20icon.png" alt="" draggable="false" />;
}
