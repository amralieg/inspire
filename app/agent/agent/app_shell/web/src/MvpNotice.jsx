import { useEffect, useState } from 'react';
import notice from '../../../../../shared/mvp_notice.json';
import { acknowledgeMvp } from './api.js';

export const MVP_NOTICE = notice;

function Frame({ children }) {
  return <div className="mvp-scrim" data-mvp-notice="">{children}</div>;
}

export function MvpDialog({ firstOpen, onDone }) {
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const accept = async () => {
    setBusy(true);
    try { await acknowledgeMvp(); } catch { }
    onDone();
  };
  useEffect(() => {
    if (firstOpen) return undefined;
    const key = (e) => { if (e.key === 'Escape') onDone(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [firstOpen, onDone]);
  return (
    <Frame>
      <div className="mvp-box" role="dialog" aria-modal="true" aria-labelledby="mvp-t">
        <h2 id="mvp-t">{notice.title}</h2>
        <p data-mvp-text="">{notice.body}</p>
        {firstOpen ? (
          <>
            <label className="mvp-ack"><input type="checkbox" data-mvp-ack="" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} /> <span>{notice.checkbox}</span></label>
            <div className="mvp-actions"><button type="button" className="btn" data-mvp-continue="" disabled={!agreed || busy} onClick={accept}>{notice.continueLabel}</button></div>
          </>
        ) : (
          <div className="mvp-actions"><button type="button" className="btn" data-mvp-close="" onClick={onDone}>{notice.closeLabel}</button></div>
        )}
      </div>
    </Frame>
  );
}

export function MvpBadge({ onOpen }) {
  return (
    <span tabIndex={0} className="mvp-badge" data-mvp-badge="" onClick={onOpen} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(); } }} aria-label={`${notice.badge}: ${notice.title}`} title={notice.title}>
      <span>{notice.badge}</span>
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" data-mvp-icon=""><path d="M12 3 2 21h20L12 3zm0 6 1 6h-2l1-6zm0 9a1 1 0 1 1 0-2 1 1 0 0 1 0 2z" fill="currentColor" /></svg>
    </span>
  );
}
