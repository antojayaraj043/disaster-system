import { useEffect, useState } from 'react';
import './OfflineBanner.css';

function OfflineBanner() {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [backendDown, setBackendDown] = useState(false);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    // Best-effort backend probe (localhost, no internet needed)
    fetch('/api/health', { method: 'GET' })
      .then((r) => setBackendDown(!r.ok))
      .catch(() => setBackendDown(true));
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  if (online && !backendDown) return null;
  return (
    <div className="offline-banner">
      {!online
        ? 'You are offline — demo mode ON. Maps, AI & SMS are simulated locally.'
        : 'Backend unreachable — demo mode ON. Your reports are saved in this browser and everything still works.'}
    </div>
  );
}

export default OfflineBanner;
