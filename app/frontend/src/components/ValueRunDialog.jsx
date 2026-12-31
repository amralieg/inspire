import { Check, CircleAlert, Loader2 } from 'lucide-react';
import ModalDialog from './ModalDialog';

const btn = 'rounded-md border border-border px-3 py-1.5 text-sm text-text-secondary hover:bg-bg-subtle';
const STATE = { waiting: 'Waiting', working: 'Calculating', done: 'Done', failed: 'Failed', stopped: 'Not started', skipped: 'Skipped' };

export default function ValueRunDialog({ run, label, done, total, onStop, onHide }) {
  const names = Object.fromEntries(run.items.map((it) => [it.id, it.name]));
  return (
    <ModalDialog titleId="value-run-title" title="Value run" onClose={onHide} widthClass="max-w-2xl"
      footer={run.running ? (
        <>
          <button data-variant="secondary" type="button" onClick={onHide} className={btn}>Run in background</button>
          <button data-variant="secondary" type="button" onClick={onStop} className={btn}>Stop</button>
        </>
      ) : <button data-variant="secondary" type="button" onClick={onHide} className={btn}>Close</button>}>
      <p data-value-run-dialog-label="" aria-live="polite" className="text-sm font-bold text-text-primary">{label}</p>
      <div role="progressbar" aria-label="Value run progress" aria-valuemin={0} aria-valuenow={done} aria-valuemax={total} className="h-2 overflow-hidden rounded-full bg-bg-subtle">
        <div className="h-full bg-primary-solid" style={{ width: `${total ? Math.round((done / total) * 100) : 0}%` }} />
      </div>
      <ul className="max-h-[48vh] divide-y divide-border overflow-y-auto rounded-xl border border-border">
        {run.rows.filter((r) => !r.extra).map((r) => (
          <li key={r.id} data-value-run-row={r.id} data-value-run-state={r.state} className="flex items-baseline gap-3 px-3 py-2 text-sm">
            <span className="min-w-0 flex-1">
              <span data-value-run-name="" title={names[r.id] || r.id} className="block min-w-[12rem] truncate whitespace-nowrap text-text-primary">{names[r.id] || r.id}</span>
              {r.state === 'skipped' && r.reason && <span data-value-run-reason="" className="block text-caption text-text-secondary">{r.reason}</span>}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs text-text-secondary">
              {r.state === 'working' && <Loader2 size={14} className="motion-safe:animate-spin" aria-hidden />}
              {r.state === 'done' && <Check size={14} className="text-success-fg" aria-hidden />}
              {r.state === 'failed' && <CircleAlert size={14} className="text-error-fg" aria-hidden />}
              {STATE[r.state] || r.state}
            </span>
          </li>
        ))}
      </ul>
    </ModalDialog>
  );
}
