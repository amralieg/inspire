import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { makeApiFetch } from '../lib/apiClient';

// REQ-482: a wait state always moves. A business reads static "Reading..." text as an app that stopped answering.
// REQ-602: a wait never names a duration (it can be longer). It shows a progress bar: done of total when the total is known, else the time so far.
export const STILL_WORKING_MS = 8000;

// Whole seconds since the caller mounted, counted from `afterMs` on (null before that); one timeout then one interval, both cleared on unmount.
export function useElapsed(afterMs = 0) {
  const [seconds, setSeconds] = useState(null);
  useEffect(() => {
    const started = Date.now();
    const tick = () => setSeconds(Math.floor((Date.now() - started) / 1000));
    let interval;
    const timer = setTimeout(() => { tick(); interval = setInterval(tick, 1000); }, afterMs);
    return () => { clearTimeout(timer); clearInterval(interval); };
  }, [afterMs]);
  return seconds;
}

// ". N s so far." from `afterMs` on; mount it only while the wait lasts.
export function Elapsed({ afterMs = 1000 }) {
  const seconds = useElapsed(afterMs);
  return seconds === null ? null : <span data-elapsed="">{`. ${seconds} s so far.`}</span>;
}

// REQ-602: the server's own count for a request that carried this progress id (GET /api/inspire/labels/progress, polled each second); 0 of 0 until it knows.
export function useServerCount(settings, id) {
  const [count, setCount] = useState({ done: 0, total: 0 });
  useEffect(() => {
    setCount({ done: 0, total: 0 });
    if (!id) return undefined;
    const read = makeApiFetch({ token: settings?.token, databricksHost: settings?.databricksHost });
    const poll = () => read(`/api/inspire/labels/progress?session_id=${encodeURIComponent(id)}`, { raise: false })
      .then((got) => { if (got && got.total > 0) setCount({ done: got.done, total: got.total }); }).catch(() => {});
    poll();
    const timer = setInterval(poll, 1000);
    return () => clearInterval(timer);
  }, [id, settings?.token, settings?.databricksHost]);
  return count;
}

// done and total known: a filled bar. Unknown total: a moving bar that reads 0 of 100 for assistive tech (V5).
export function ProgressBar({ done, total, label = 'Progress' }) {
  const known = total > 0;
  const percent = known ? Math.min(100, Math.round((done / total) * 100)) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={known ? total : 100} aria-valuenow={known ? done : 0} className="mt-1 h-2 w-full overflow-hidden rounded-full bg-bg-subtle">
      <div className={`h-full rounded-full bg-db-red ${known ? 'transition-[width] duration-500' : 'w-1/3 motion-safe:animate-pulse'}`} style={known ? { width: `${Math.max(percent, 4)}%` } : undefined} />
    </div>
  );
}

// A spinner, the text, (V5) the hint line once the work is known to have more than one part (a one-part wait is short), and after STILL_WORKING_MS a second line with the time so far. `bar` adds the progress bar; done and total (when known) fill it.
// Other props (data-*, className, id) go on the wrapper, so a site keeps its selectors and its look.
export default function BusyNote({ text, size = 14, inline = false, stillAfterMs = STILL_WORKING_MS, bar = false, hint = '', done, total, className = '', ...rest }) {
  const seconds = useElapsed(stillAfterMs);
  const still = seconds !== null;
  const known = total > 0;
  const Wrapper = inline ? 'span' : 'div';
  return (
    <Wrapper role="status" aria-live="polite" {...rest} className={className}>
      <span className="inline-flex items-center gap-1.5">
        <Loader2 size={size} className="shrink-0 motion-safe:animate-spin" aria-hidden />
        <span>{text}</span>
        {known && <span data-busy-count="">{done} of {total}</span>}
      </span>
      {(bar || known) && <ProgressBar done={done} total={total} label={text} />}
      {hint && total > 1 && <span data-busy-hint="" className="block text-text-tertiary">{hint}</span>}
      {still && <span data-busy-still="" className="block text-text-tertiary">{`Still working. ${seconds} s so far.`}</span>}
    </Wrapper>
  );
}
