import { CalendarDays, CircleDollarSign, Clock, ShieldCheck, TrendingUp } from 'lucide-react';
import { moneyText } from './ValueBox';
import ValueHow from './ValueHow';
import ConfidenceMeter from './valueWizard/ConfidenceMeter.jsx';
import { dataShareOf, projectionRows, ragOf, totalFormulaOf } from '../lib/valueModel.js';

// REQ-1541 (option A, D-C123-1): the value page in plain words. One big number, two small tiles, one trust tile and a bar for each year;
// the full calculation sits behind "How we got this number". Presentation only: every figure is the server's (yearly) or read by the
// same lib functions the wizard uses; nothing is calculated here.
const TRUST = { green: ['Good', 'border-success/40 bg-success-bg text-success-fg'], amber: ['Fair', 'border-warning/40 bg-warning-bg text-warning-fg'], red: ['Low', 'border-error/30 bg-error-bg text-error-fg'] };
const TILE = 'min-w-0 flex-1 rounded-lg border border-border bg-bg-subtle px-3 py-2';
const finite = (v) => Number.isFinite(Number(v)) && v !== null && v !== '';

export function trustOf(plan, answers, yearly) {
  try {
    const terms = totalFormulaOf({ plan, answers, yearly }).terms.filter((t) => t.id !== 'credit');
    if (!terms.length) return null;
    const share = dataShareOf(terms);
    return { label: TRUST[ragOf('data_share', share)][0], tone: TRUST[ragOf('data_share', share)][1], line: `${terms.filter((t) => t.source === 'data').length} of ${terms.length} numbers come from your data.` };
  } catch { return null; }
}

export default function ValueBigNumber({ yearly, answers, onOpen }) {
  if (!yearly || !finite(yearly.total?.amount)) return null;
  const unit = yearly.total.unit || yearly.currency;
  const rows = projectionRows(yearly.projection, answers?.economics);
  const top = Math.max(1, ...rows.map((r) => Number(r.gross) || 0));
  const costed = yearly.projection && !yearly.projection.gross_only;
  const payback = costed ? yearly.projection.payback_months : undefined;
  const trust = trustOf(answers?.plan, answers, yearly);
  return (
    <div data-value-big="" className="mt-3 space-y-3">
      <div>
        <div data-value-big-head="" className="flex items-center gap-2"><CircleDollarSign size={24} className="shrink-0 text-text-secondary" aria-hidden="true" />
        <p data-value-big-number="" className="text-3xl font-extrabold tabular-nums text-text-primary">{`${moneyText(unit, yearly.total.amount)} a year`}</p></div>
        <p className="text-sm text-text-secondary">This is our best guess of what this use case is worth.</p>
        <p data-value-confidence="" className="text-sm"><ConfidenceMeter level={answers?.confidence} /></p>
      </div>
      <div className="flex flex-wrap gap-2">
        {costed && finite(payback) && (
          <div data-value-tile="payback" className={TILE}><p className="text-sm text-text-secondary"><Clock size={14} className="me-1 inline align-[-2px] text-text-secondary" aria-hidden="true" />Pays back in</p><p className="text-lg font-bold tabular-nums text-text-primary">{`${payback} ${Number(payback) === 1 ? 'month' : 'months'}`}</p></div>
        )}
        {costed && rows.length > 0 && (
          <div data-value-tile="profit" className={TILE}><p className="text-sm text-text-secondary"><TrendingUp size={14} className="me-1 inline align-[-2px] text-text-secondary" aria-hidden="true" />Profit over 3 years</p><p className="text-lg font-bold tabular-nums text-text-primary">{moneyText(unit, rows.reduce((s, r) => s + r.net, 0))}</p></div>
        )}
        {trust && (
          <div data-value-tile="trust" className={TILE}><p className="text-sm text-text-secondary"><ShieldCheck size={14} className="me-1 inline align-[-2px] text-text-secondary" aria-hidden="true" />How much we trust it</p>
            <p className="flex items-center gap-2 text-lg font-bold text-text-primary"><span className={`rounded-full border px-2 text-sm ${trust.tone}`}>{trust.label}</span></p>
            <p className="text-sm text-text-secondary">{trust.line}</p></div>
        )}
      </div>
      {rows.length > 0 && (
        <ul data-value-years="" aria-label="Value by year" className="space-y-1">
          {rows.map((r) => (
            <li key={r.year} data-value-year={r.year} className="flex items-center gap-2 text-sm">
              <span className="w-16 shrink-0 text-text-secondary"><CalendarDays size={14} className="me-1 inline align-[-2px]" aria-hidden="true" />{`Year ${r.year}`}</span>
              <span className="h-3 min-w-0 flex-1 rounded bg-bg-subtle"><span className="block h-3 rounded bg-primary-solid" style={{ width: `${Math.max(2, Math.round(((Number(r.gross) || 0) / top) * 100))}%` }} /></span>
              <span className="w-16 shrink-0 text-end font-semibold tabular-nums text-text-primary">{moneyText(unit, r.gross)}</span>
            </li>
          ))}
        </ul>
      )}
      <ValueHow yearly={yearly} onOpen={onOpen} />
    </div>
  );
}
