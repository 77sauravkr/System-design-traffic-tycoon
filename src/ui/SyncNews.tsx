import { useEffect, useState } from 'react';

/** Screens read saved progress when they open, so news from another device needs a reload. You choose when. */
export function SyncNews() {
  const [news, setNews] = useState(false);
  useEffect(() => {
    const show = () => setNews(true);
    addEventListener('sync-news', show);
    return () => removeEventListener('sync-news', show);
  }, []);
  if (!news) return null;
  return (
    <div className="toast" role="status">
      <span>New progress arrived from your other device.</span>
      <button className="primary" onClick={() => location.reload()}>
        Show it
      </button>
      <button onClick={() => setNews(false)}>Later</button>
    </div>
  );
}
