import { useEffect, useRef, useState } from 'react';
import { PREVIEW_DEBOUNCE_MS, PREVIEW_ROUTE, answersKey, bodyOf } from '../../lib/valueWizard.js';

// REQ-436: the live amounts. Every change of the answers asks the server (the latest request wins); no amount is worked out here.
// REQ-450 (Amr: "change AFTER I leave it not while I move it"): while a pointer is held down nothing is asked; the release sends the latest answers. Keys and typing are throttled to PREVIEW_DEBOUNCE_MS.
export default function usePreview(plan, answers, apiPostJson) {
  const [state, setState] = useState({ status: 'updating', yearly: null, error: '' });
  const latest = useRef(0);
  const lastSent = useRef(0);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    const on = (v) => () => setHeld(v);
    const down = on(true); const up = on(false);
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
    return () => { window.removeEventListener('pointerdown', down, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); };
  }, []);
  const sent = useRef('');
  const key = plan && answers ? `${plan.grouping}|${answersKey(answers)}` : '';
  useEffect(() => {
    if (!key || held || sent.current === key) return undefined;
    latest.current += 1;
    const mine = latest.current;
    setState((s) => ({ ...s, status: 'updating' }));
    const wait = Math.max(0, PREVIEW_DEBOUNCE_MS - (Date.now() - lastSent.current));
    const timer = setTimeout(async () => {
      lastSent.current = Date.now();
      sent.current = key;
      try {
        const got = await apiPostJson(PREVIEW_ROUTE, bodyOf(plan, answers));
        if (mine === latest.current) setState({ status: 'ready', yearly: got?.yearly || null, error: '' });
      } catch (err) {
        if (mine === latest.current) setState((s) => ({ ...s, status: 'error', error: String(err?.message || err || 'The value could not be worked out.') }));
      }
    }, wait);
    return () => clearTimeout(timer);
  }, [key, held]); // eslint-disable-line react-hooks/exhaustive-deps
  return state;
}
