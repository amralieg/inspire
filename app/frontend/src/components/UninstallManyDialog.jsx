import { useEffect, useState } from 'react';
import ModalDialog from './ModalDialog';
import BusyNote from './BusyNote';
import { PlainMessage } from './TechnicalDetails';
import { runRows } from '../lib/uninstallMany';

// REQ-802: "Uninstall N Apps" for the ticked use cases. One confirm lists every App and, as REQ-460 does for one, the unticked use cases that
// share them; confirming queues the same Uninstall version the single path queues, a few at a time, one row each with its own result and Try again.
export default function UninstallManyDialog({ ucs, sessionId, inspireDb, warehouseId, post, onClose, onChanged }) {
  const [plan, setPlan] = useState(null); // { rows } once the plan is read
  const [error, setError] = useState('');
  const [started, setStarted] = useState(false);
  const [state, setState] = useState({}); // key -> { state, error }
  const base = { inspire_database: inspireDb, warehouse_id: warehouseId };
  useEffect(() => {
    post('/api/inspire/implement/uninstall-plan', { ...base, session_id: sessionId, use_case_ids: ucs.map((u) => u.id) })
      .then((got) => {
        const built = new Set(got.items.filter((i) => i.built).map((i) => i.use_case_id));
        const own = ucs.filter((u) => built.has(u.id)).map((u) => ({ key: `${sessionId}|${u.id}`, sessionId, id: u.id, name: u.name, shared: false }));
        const extra = got.shared.map((u) => ({ key: `${u.session_id}|${u.use_case_id}`, sessionId: String(u.session_id), id: u.use_case_id, name: u.name || u.use_case_id, shared: true }));
        setPlan({ rows: [...own, ...extra] });
      })
      .catch((err) => setError(err.message || 'go/inspire could not check which Apps these use cases have.'));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const patch = (key, p) => setState((prev) => ({ ...prev, [key]: { ...prev[key], ...p } }));
  const run = async (rows) => {
    setStarted(true);
    await runRows(rows, (r) => post('/api/inspire/implement/uninstall-one', { ...base, session_id: r.sessionId, use_case_id: r.id }), patch);
    onChanged?.();
  };
  const rows = plan?.rows || [];
  const own = rows.filter((r) => !r.shared);
  const extra = rows.filter((r) => r.shared);
  const working = rows.some((r) => ['working'].includes(state[r.key]?.state));
  const label = (r) => ({ working: 'Uninstalling...', done: 'Uninstall queued', failed: 'Failed' }[state[r.key]?.state] || 'Waiting');
  const btn = 'rounded-md px-3 py-1.5 text-xs font-semibold';
  return (
    <ModalDialog titleId="uninstall-many-title" title={`Uninstall ${own.length || ucs.length} Apps`} onClose={working ? () => {} : onClose} dialogAttrs={{ 'data-uninstall-many': '' }}
      footer={<>
        <button data-variant="secondary" type="button" disabled={working} onClick={onClose} className={`${btn} border border-border text-text-primary hover:bg-bg-subtle disabled:opacity-50`}>{started ? 'Close' : 'Cancel'}</button>
        {!started && <button type="button" disabled={!plan || !rows.length} onClick={() => run(rows)} className={`${btn} bg-primary-solid text-white hover:bg-primary-solid-hover disabled:opacity-50`}>Uninstall {own.length} Apps</button>}
      </>}>
      {error && <PlainMessage role="alert" className="text-sm text-danger" text={error} />}
      {!plan && !error && <BusyNote className="text-sm text-text-secondary" text="Checking which Apps are built" />}
      {plan && !rows.length && <p className="text-sm text-text-secondary">None of the selected use cases has a built App.</p>}
      {plan && rows.length > 0 && (
        <div className="space-y-2 text-sm text-text-primary">
          {!started && <p>go/inspire deletes the notebook, job, dashboard, Genie Agent, App and alert each of these use cases built, in a new version of each. Result tables and history stay.</p>}
          <ul className="space-y-1" data-uninstall-rows="">
            {own.map((r) => <Row key={r.key} r={r} s={state[r.key]} label={label(r)} onRetry={() => run([r])} />)}
          </ul>
          {extra.length > 0 && (
            <div data-uninstall-shared="" className="space-y-1">
              <p className="font-semibold">These use cases share an App with the selection, so they are uninstalled too:</p>
              <ul className="space-y-1">{extra.map((r) => <Row key={r.key} r={r} s={state[r.key]} label={label(r)} onRetry={() => run([r])} />)}</ul>
            </div>
          )}
        </div>
      )}
    </ModalDialog>
  );
}

function Row({ r, s, label, onRetry }) {
  return (
    <li data-uninstall-row={r.id} data-state={s?.state || 'waiting'} className="flex items-center gap-2">
      <span className="min-w-0 flex-1 truncate">{r.name}</span>
      <span className="text-xs text-text-secondary">{label}</span>
      {s?.state === 'failed' && (
        <>
          <PlainMessage role="alert" className="text-xs text-danger" text={s.error} />
          <button data-variant="secondary" type="button" onClick={onRetry} className="rounded-md border border-border px-2 py-1 text-xs font-semibold hover:bg-bg-subtle">Try again</button>
        </>
      )}
    </li>
  );
}
