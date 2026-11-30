import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { autoValueItems, runBulk, valueWorker } from './valueBulk.js';
import { saveAnswers, tableOfUseCase } from './calculatedValue.js';
import { nameOfUseCase, trackingIdOf } from './useCaseFields.js';

// REQ-443: the bulk value run lives here, above the pages, so it survives leaving Results. One run at a time:
// { sessionId, items, rows, running, open, gots } where gots is { <use case id>: the save's reply } for each row that is done.
const Ctx = createContext(null);

export const useValueBulkRun = () => useContext(Ctx) || { run: null, start: () => {}, enqueue: () => {}, stop: () => {}, retry: () => {}, show: () => {}, hide: () => {}, dismiss: () => {} };

// REQ-593 C4 B4: use cases with no saved value (landed on Results, or live on the Monitor) join the bulk run on their own, in the background.
export function useAutoValue({ useCases, calculated, apiPostJson, apiPutJson, showcase, inspireDb, warehouseId, sessionId }) {
  const { enqueue } = useValueBulkRun();
  const queued = useRef({ session: '', ids: new Set() });
  useEffect(() => {
    if (showcase || !calculated.loaded || !inspireDb || !warehouseId || !sessionId) return;
    if (queued.current.session !== String(sessionId)) queued.current = { session: String(sessionId), ids: new Set() };
    const items = autoValueItems(useCases, { idOf: trackingIdOf, tableOf: tableOfUseCase, nameOf: nameOfUseCase, saved: calculated.byId, queued: queued.current.ids });
    if (!items.length) return;
    items.forEach((it) => queued.current.ids.add(it.id));
    const where = { inspireDatabase: inspireDb, warehouseId, sessionId };
    enqueue({ sessionId, items, worker: valueWorker({ apiPostJson, ...where, save: (id, table, answers) => saveAnswers(apiPutJson, where, id, table, answers) }) });
  }, [useCases, calculated.loaded, calculated.byId, showcase, inspireDb, warehouseId, sessionId]); // eslint-disable-line react-hooks/exhaustive-deps
}

// The number of rows that count: every row that is not skipped.
export const bulkCounts = (run) => {
  const todo = (run?.rows || []).filter((r) => r.state !== 'skipped');
  return { done: todo.filter((r) => r.state === 'done').length, total: todo.length };
};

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
    const merge = (next) => {
      if (L.token !== token) return;
      setRun((prev) => (prev ? { ...prev, rows: onlyRows ? prev.rows.map((r) => next.find((n) => n.id === r.id) || r) : next, gots: { ...L.gots } } : prev));
    };
    runBulk({ items, worker, onUpdate: merge, signal: onlyRows ? null : L.ctl.signal, afterRun: L.worker?.afterRun || null }).then(() => {
      L.active -= 1;
      if (L.token === token) setRun((prev) => (prev ? { ...prev, running: L.active > 0 } : prev));
    });
  }, []);

  const start = useCallback(({ sessionId, items, worker, open = true }) => {
    const L = live.current;
    L.token += 1;
    L.ctl = new AbortController();
    L.active = 0;
    L.gots = {};
    L.worker = worker;
    L.items = items;
    L.sessionId = String(sessionId ?? '');
    setRun({ sessionId: String(sessionId ?? ''), items, rows: items.map((it) => (it.skip ? { id: it.id, state: 'skipped', reason: it.skip } : { id: it.id, state: 'waiting' })),
      running: true, open, gots: {} });
    track(L.token, items, false);
  }, [track]);
  // REQ-593 C4: use cases that land while a run for this session is going join it; with no run for the session, they start one.
  const enqueue = useCallback(({ sessionId, items: asked, worker }) => {
    const L = live.current;
    const here = String(sessionId ?? '');
    const items = L.sessionId === here ? asked.filter((it) => !L.items.some((x) => x.id === it.id)) : asked; // the Monitor and Results both ask: one run per use case
    if (!items.length) return;
    if (!L.items.length || L.sessionId !== here) { L.sessionId = here; start({ sessionId, items, worker, open: false }); return; }
    L.items = [...L.items, ...items];
    setRun((prev) => (prev ? { ...prev, items: L.items, rows: [...prev.rows, ...items.map((it) => ({ id: it.id, state: 'waiting' }))], running: true } : prev));
    track(L.token, items, true);
  }, [start, track]);
  const stop = useCallback(() => live.current.ctl?.abort(), []);
  const retry = useCallback((id) => {
    const L = live.current;
    const item = L.items.find((it) => it.id === id);
    if (!item) return;
    setRun((prev) => (prev ? { ...prev, running: true } : prev));
    track(L.token, [item], true);
  }, [track]);
  const show = useCallback(() => setRun((prev) => (prev ? { ...prev, open: true } : prev)), []);
  const hide = useCallback(() => setRun((prev) => (prev && prev.open ? { ...prev, open: false } : prev)), []);
  const dismiss = useCallback(() => { live.current.token += 1; setRun(null); }, []);

  const value = useMemo(() => ({ run, start, enqueue, stop, retry, show, hide, dismiss }), [run, start, enqueue, stop, retry, show, hide, dismiss]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
