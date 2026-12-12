import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SOURCE_GONE_NOTICE, autoValueItems, discoverReviewDue, runBulk, runReviewAfter, runProgress, valueWorker } from './valueBulk.js';
import { saveAnswers } from './calculatedValue.js';
import { runCurrencyOf } from './runCurrency.js';

// REQ-443: the bulk value run lives here, above the pages, so it survives leaving Results. One run at a time:
// { sessionId, items, rows, running, gots } where gots is { <use case id>: the save's reply } for each row that is done.
const Ctx = createContext(null);

export const useValueBulkRun = () => useContext(Ctx) || { run: null, start: () => {}, enqueue: () => {} };

// REQ-593 C4 B4: use cases with no saved value (landed on Results, or live on the Monitor) join the bulk run on their own, in the background.
// The worker of a run: the plan, the defaults, then the save (a new version, never a delete: backend PUT /api/inspire/value/answers appends via nextVersion + appendAnswers).
export const runWorker = ({ apiPostJson, apiPutJson, inspireDb, warehouseId, sessionId }) => {
  const where = { inspireDatabase: inspireDb, warehouseId, sessionId };
  return valueWorker({ apiPostJson, ...where, save: (id, table, answers) => saveAnswers(apiPutJson, where, id, table, answers), currency: () => runCurrencyOf(sessionId) }); // REQ-789
};

export function useAutoValue({ useCases, calculated, apiPostJson, apiPutJson, showcase, inspireDb, warehouseId, sessionId }) {
  const { enqueue } = useValueBulkRun();
  const queued = useRef({ session: '', ids: new Set(), review: false });
  useEffect(() => {
    if (showcase || !calculated.loaded || !inspireDb || !warehouseId || !sessionId) return;
    if (queued.current.session !== String(sessionId)) queued.current = { session: String(sessionId), ids: new Set(), review: false };
    if (!queued.current.review && discoverReviewDue(calculated.byId)) { queued.current.review = true; runReviewAfter({ apiPostJson, inspireDatabase: inspireDb, warehouseId, sessionId })()?.catch?.(() => {}); }
    const items = autoValueItems(useCases, calculated.byId).filter((it) => !queued.current.ids.has(it.id));
    if (!items.length) return;
    items.forEach((it) => queued.current.ids.add(it.id));
    enqueue({ sessionId, items, worker: runWorker({ apiPostJson, apiPutJson, inspireDb, warehouseId, sessionId }) });
  }, [useCases, calculated.loaded, calculated.byId, showcase, inspireDb, warehouseId, sessionId]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function ValueBulkRunProvider({ children }) {
  const [run, setRun] = useState(null);
  const live = useRef({ token: 0, ctl: null, active: 0, gots: {}, worker: null, items: [] });

  const track = useCallback((token, items, onlyRows) => {
    const L = live.current;
    const worker = async (item) => {
      const got = await L.worker(item);
      if (L.token === token) L.gots[item.id] = got;
      return got;
    };
    L.active += 1;
    // REQ-806: a 600 use case run reports after every use case; one render per 150 ms takes the newest rows instead of 600 renders of the whole page.
    let latest = null; let timer = 0;
    const flush = () => {
      clearTimeout(timer); timer = 0;
      const next = latest; latest = null;
      if (!next || L.token !== token) return;
      setRun((prev) => (prev ? { ...prev, rows: onlyRows ? prev.rows.map((r) => ({ ...(next.find((n) => n.id === r.id) || r), extra: r.extra })) : next, gots: { ...L.gots } } : prev));
    };
    const merge = (next) => { latest = next; timer ||= setTimeout(flush, 150); };
    runBulk({ items, worker, onUpdate: merge, signal: onlyRows ? null : L.ctl.signal, afterRun: L.worker?.afterRun || null }).then(() => {
      L.active -= 1;
      flush();
      if (L.token === token) setRun((prev) => (prev ? { ...prev, running: L.active > 0 } : prev));
    });
  }, []);

  const start = useCallback(({ sessionId, items, worker, auto }) => {
    const L = live.current;
    L.token += 1;
    L.ctl = new AbortController();
    L.active = 0;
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
  const value = useMemo(() => ({ run, start, enqueue }), [run, start, enqueue]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// REQ-769: at the top of the use cases: the progress bar and, on its left, the box with the total of the values finished so far.
export function ValueRunProgress({ sessionId }) {
  const { run } = useValueBulkRun();
  if (!run || run.sessionId !== String(sessionId ?? '') || run.rows.length < 2) return null;
  const { done, total, label, totals } = runProgress(run.rows);
  return (
    <div data-value-run-progress="" className="mb-2 flex items-center gap-3 rounded-xl border border-border bg-surface p-2">
      <div data-value-run-total="" className="flex min-w-[8rem] flex-col items-center rounded-lg border border-border px-3 py-1 text-center">
        <span className="text-caption text-text-secondary">Value so far</span>
        <span data-total-amount="" className="text-[18px] font-extrabold tabular-nums text-text-primary">{totals.length ? totals.map((t) => t.text).join(' + ') : '0'}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p data-value-run-label="" role="status" className="text-caption text-text-primary">{label}</p>
        <progress aria-label="Value progress" max={total || 1} value={done} className="h-2 w-full" />
        {run.rows.some((r) => r.gone) && <p data-value-run-notice="" role="alert" className="text-caption text-text-primary">{SOURCE_GONE_NOTICE}</p>}
      </div>
    </div>
  );
}
