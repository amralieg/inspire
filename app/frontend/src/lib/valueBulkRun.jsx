import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SOURCE_GONE_NOTICE, autoValueItems, discoverReviewDue, runBulk, runReviewAfter, runProgress, valueWorker } from './valueBulk.js';
import { saveAnswers } from './calculatedValue.js';
import { runCurrencyOf } from './runCurrency.js';
import BackgroundRunBar from '../components/BackgroundRunBar';
import ValueRunDialog from '../components/ValueRunDialog';

// REQ-443: the bulk value run lives here, above the pages, so it survives leaving Results. One run at a time:
// { sessionId, items, rows, running, gots } where gots is { <use case id>: the save's reply } for each row that is done.
const Ctx = createContext(null);

export const useValueBulkRun = () => useContext(Ctx) || { run: null, shown: false, start: () => {}, enqueue: () => {}, stop: () => {}, dismiss: () => {}, show: () => {}, hide: () => {} };

// REQ-593 C4 B4: use cases with no saved value (landed on Results, or live on the Monitor) join the bulk run on their own, in the background.
// The worker of a run: the plan, the defaults, then the save (a new version, never a delete: backend PUT /api/inspire/value/answers appends via nextVersion + appendAnswers).
export const runWorker = ({ apiPostJson, apiPutJson, inspireDb, warehouseId, sessionId }) => {
  const where = { inspireDatabase: inspireDb, warehouseId, sessionId };
  return valueWorker({ apiPostJson, ...where, save: (id, table, answers) => saveAnswers(apiPutJson, where, id, table, answers), currency: () => runCurrencyOf(sessionId) }); // REQ-789
};

// C74-REVIEW-PUT-ONLOAD: a save with no person's action runs only once the session row SAYS the person may edit (mayEdit === true). A row not
// loaded yet, or a row with no answer, is not a yes: a view-only person's page load writes nothing (the server would answer 403).
export function useAutoValue({ useCases, calculated, apiPostJson, apiPutJson, showcase, mayEdit, inspireDb, warehouseId, sessionId }) {
  const { enqueue } = useValueBulkRun();
  const queued = useRef({ session: '', ids: new Set(), review: false });
  useEffect(() => {
    if (showcase || mayEdit !== true || !calculated.loaded || !inspireDb || !warehouseId || !sessionId) return;
    if (queued.current.session !== String(sessionId)) queued.current = { session: String(sessionId), ids: new Set(), review: false };
    if (!queued.current.review && discoverReviewDue(calculated.byId)) { queued.current.review = true; runReviewAfter({ apiPostJson, inspireDatabase: inspireDb, warehouseId, sessionId })()?.catch?.(() => {}); }
    const items = autoValueItems(useCases, calculated.byId).filter((it) => !queued.current.ids.has(it.id));
    if (!items.length) return;
    items.forEach((it) => queued.current.ids.add(it.id));
    enqueue({ sessionId, items, worker: runWorker({ apiPostJson, apiPutJson, inspireDb, warehouseId, sessionId }) });
  }, [useCases, calculated.loaded, calculated.byId, showcase, mayEdit, inspireDb, warehouseId, sessionId]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function ValueBulkRunProvider({ children }) {
  const [run, setRun] = useState(null);
  const [shown, setShown] = useState(false);
  const live = useRef({ token: 0, ctl: null, active: 0, gots: {}, worker: null, items: [], flushers: new Set(), pool: { inFlight: 0, pumps: new Set() } });

  const track = useCallback((token, items, onlyRows) => {
    const L = live.current;
    const worker = async (item) => {
      const got = await L.worker(item);
      if (L.token === token) L.gots[item.id] = got;
      return got;
    };
    L.active += 1;
    // REQ-806: a 600 use case run reports after every use case; one render per 150 ms takes the newest rows instead of 600 renders of the whole page.
    let latest = null; let last = null; let timer = 0; let flushedAt = 0;
    const publish = (next) => setRun((prev) => (prev ? { ...prev, rows: onlyRows ? prev.rows.map((r) => ({ ...(next.find((n) => n.id === r.id) || r), extra: r.extra })) : next, gots: { ...L.gots } } : prev));
    const flush = () => {
      clearTimeout(timer); timer = 0; flushedAt = Date.now();
      const next = latest; latest = null;
      if (!next || L.token !== token) return;
      // REQ-619 d: the progress of a background run is a transition, so a click on the page (Show all, a tab) renders first and is never queued behind a run's render.
      startTransition(() => publish(next));
    };
    // REQ-443: opening the run dialog shows the rows as they are now, not the last throttled or still pending transition render.
    const now = () => { if (!last || L.token !== token) return; clearTimeout(timer); timer = 0; latest = null; flushedAt = Date.now(); publish(last); };
    L.flushers.add(now);
    const merge = (next) => { latest = next; last = next; timer ||= setTimeout(flush, Math.max(0, 150 - (Date.now() - flushedAt))); };
    runBulk({ items, worker, onUpdate: merge, signal: L.ctl.signal, afterRun: L.worker?.afterRun || null, pool: L.pool }).then(() => {
      L.active -= 1;
      L.flushers.delete(now);
      flush();
      if (L.token === token) setRun((prev) => (prev ? { ...prev, running: L.active > 0 } : prev));
    });
  }, []);

  const start = useCallback(({ sessionId, items, worker, auto }) => {
    const L = live.current;
    L.token += 1;
    L.ctl = new AbortController();
    L.active = 0;
    L.pool = { inFlight: 0, pumps: new Set() };
    L.gots = {};
    L.worker = worker;
    L.items = items;
    L.picked = !auto; // T-784-01: a run the person started counts only its ticked use cases; later auto ones run on, outside its count
    L.sessionId = String(sessionId ?? '');
    setRun({ sessionId: String(sessionId ?? ''), items, rows: items.map((it) => (it.skip ? { id: it.id, state: 'skipped', reason: it.skip } : { id: it.id, state: 'waiting' })),
      running: true, gots: {} });
    track(L.token, items, false);
  }, [track]);
  // REQ-593 C4: use cases that land while a run for this session is going join it; with no run for the session, they start one.
  const enqueue = useCallback(({ sessionId, items: asked, worker }) => {
    const L = live.current;
    const here = String(sessionId ?? '');
    const items = L.sessionId === here ? asked.filter((it) => !L.items.some((x) => x.id === it.id)) : asked; // the Monitor and Results both ask: one run per use case
    if (!items.length) return;
    if (!L.items.length || L.sessionId !== here) { L.sessionId = here; start({ sessionId, items, worker, auto: true }); return; }
    L.items = [...L.items, ...items];
    setRun((prev) => (prev ? { ...prev, items: L.items, rows: [...prev.rows, ...items.map((it) => ({ id: it.id, state: 'waiting', ...(L.picked ? { extra: true } : {}) }))], running: true } : prev));
    track(L.token, items, true);
  }, [start, track]);
  // REQ-443: Stop ends the waiting rows (the ones in flight finish); a fresh signal lets later use cases still join. Dismiss clears a finished run's bar.
  const stop = useCallback(() => { const L = live.current; L.ctl?.abort(); L.ctl = new AbortController(); }, []);
  const dismiss = useCallback(() => { const L = live.current; L.items = []; L.sessionId = ''; setRun(null); setShown(false); }, []);
  const show = useCallback(() => { live.current.flushers.forEach((now) => now()); setShown(true); }, []);
  const hide = useCallback(() => setShown(false), []);
  const value = useMemo(() => ({ run, shown, start, enqueue, stop, dismiss, show, hide }), [run, shown, start, enqueue, stop, dismiss, show, hide]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// REQ-769, REQ-443: at the top of the use cases: the box with the total of the values finished so far and the run's bar (the docs run's BackgroundRunBar: Open, Stop, Dismiss).
// Open takes you to the use case being calculated (or the first one not done).
export function ValueRunProgress({ sessionId, valued }) {
  const { run, shown, stop, dismiss, show, hide } = useValueBulkRun();
  if (!run || run.sessionId !== String(sessionId ?? '') || !run.rows.length) return null; // REQ-1552: a first run of one use case shows its "n of N" too
  const { done, total, label, totals } = runProgress(run.rows, valued);
  const open = () => {
    const at = run.rows.find((r) => r.state === 'working') || run.rows.find((r) => r.state === 'waiting' || r.state === 'failed') || run.rows[0];
    const card = [...document.querySelectorAll('[data-use-case-id]')].find((el) => el.getAttribute('data-use-case-id') === String(at.id));
    card?.scrollIntoView?.({ block: 'center' });
    card?.setAttribute('data-value-run-opened', '');
    show();
  };
  return (
    <div data-value-run-progress="" aria-busy={run.running || run.rows.some((r) => r.state === 'working' || r.state === 'waiting') ? 'true' : undefined} className="mb-2 flex items-start gap-3 rounded-xl border border-border bg-surface p-2">
      <div data-value-run-total="" className="flex min-w-[8rem] flex-col items-center rounded-lg border border-border px-3 py-1 text-center">
        <span className="text-caption text-text-secondary">Value so far</span>
        <span data-total-amount="" className="text-[18px] font-extrabold tabular-nums text-text-primary">{totals.length ? totals.map((t) => t.text).join(' + ') : '0'}</span>
      </div>
      <div className="min-w-0 flex-1">
        <BackgroundRunBar barAttrs={{ 'data-value-bg': '' }} textAttrs={{ 'data-value-run-label': '', role: 'status' }} running={run.running} text={label}
          meterLabel="Value progress" done={done} total={total} onOpen={run.rows.length > 1 ? open : undefined} onStop={stop} onDismiss={dismiss} />
        {shown && <ValueRunDialog run={run} label={label} done={done} total={total} onStop={stop} onHide={hide} />}
        {run.rows.some((r) => r.gone) && <p data-value-run-notice="" role="alert" className="text-caption text-text-primary">{SOURCE_GONE_NOTICE}</p>}
      </div>
    </div>
  );
}
