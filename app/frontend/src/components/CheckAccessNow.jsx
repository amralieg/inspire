// REQ-828: after any Request Access, one button re-checks every table requested in this session and says per table: granted or still waiting.
import { useState, useSyncExternalStore } from 'react';
import { Loader2 } from 'lucide-react';
import { canReadNow, getRequested, subscribeRequested } from '../lib/accessRequest';

export default function CheckAccessNow() {
  const asked = useSyncExternalStore(subscribeRequested, getRequested);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState({});
  if (!asked.length) return null;
  const check = async () => {
    setBusy(true);
    const got = await canReadNow(asked).catch(() => null);
    const readable = new Set((got?.results || []).filter((r) => r.readable).map((r) => r.full_name));
    setState(Object.fromEntries(asked.map((o) => [o.full_name, readable.has(o.full_name) ? 'granted' : 'waiting'])));
    setBusy(false);
  };
  return (
    <div data-check-access-now="" className="space-y-1">
      <button data-variant="secondary" type="button" onClick={check} disabled={busy} className="px-3 py-1.5 rounded-md text-xs font-semibold border border-border hover:border-border-strong disabled:opacity-60 inline-flex items-center gap-1.5">{busy && <Loader2 size={14} className="animate-spin" aria-hidden />}{busy ? 'Checking...' : 'Check Access Now'}</button>
      {asked.filter((o) => state[o.full_name]).map((o) => (
        <p key={o.full_name} data-check-access-row={o.full_name} data-check-access-state={state[o.full_name]} className={`text-xs ${state[o.full_name] === 'granted' ? 'text-success-fg' : 'text-warning-fg'}`}>
          {o.full_name}: {state[o.full_name] === 'granted' ? 'granted' : 'still waiting'}
        </p>
      ))}
    </div>
  );
}
