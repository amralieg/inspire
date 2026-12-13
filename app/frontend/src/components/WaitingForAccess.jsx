// REQ-593: a build that answered waiting_for_access started nothing. Every build submit site shows this one panel.
import RequestAccessBar from './RequestAccessBar';

export default function WaitingForAccess({ tables, onRetry }) {
  return (
    <div data-waiting-for-access="" role="status" className="bg-warning-bg border border-warning/30 rounded-md px-3 py-2 text-xs text-warning-fg space-y-1">
      <p className="font-semibold">Access needed. go/inspire cannot read these tables yet, so nothing was built.</p>
      <ul>{tables.map((t) => <li key={t.table}>{t.table}: owned by {t.owner || 'unknown'}</li>)}</ul>
      <RequestAccessBar objects={tables.map((t) => ({ type: 'table', full_name: t.table }))} onSent={() => {}} />
      <button data-variant="secondary" type="button" onClick={onRetry} className="px-3 py-1.5 rounded-md text-xs font-semibold border border-border hover:border-border-strong">Try again</button>
    </div>
  );
}
