import { X } from 'lucide-react';
import { PlainMessage } from '../TechnicalDetails';
import { moneyText } from '../../lib/valueWizard.js';
import { addAdjustment, addStarterAdjustment, ADJUSTMENT_STARTERS, setAdjustment, removeAdjustment, MAX_ADJUSTMENTS } from '../../lib/valueAdjustments.js';

// REQ-782 "Your adjustments": factors the person knows and Inspire did not consider. Every amount shown is the server's echo; nothing is computed here.
const symbolOf = (currency) => {
  try { return new Intl.NumberFormat('en', { style: 'currency', currency }).formatToParts(0).find((p) => p.type === 'currency')?.value || currency; } catch { return currency; }
};
const cell = 'w-full rounded-md border border-border bg-bg px-2 py-1 text-sm';

export default function StepAdjustments({ plan, answers, yearly, onAdjustments, status, error }) {
  const rows = Array.isArray(answers.adjustments) ? answers.adjustments : [];
  const currency = answers.currency || yearly?.total?.unit;
  const stale = status === 'error';
  const echo = stale ? [] : yearly?.adjustments || [];
  const kinds = (plan.drivers || []).filter((d) => answers.drivers?.[d.id]?.on);
  const edit = (id, patch) => onAdjustments(setAdjustment(rows, id, patch));
  const field = (r, f, extra) => ({ 'data-adj-field': f, 'aria-label': `${f} of ${r.name || 'this factor'}`, className: cell, ...extra });
  return (
    <div data-wizard-page="adjustments" className="space-y-2">
      <div>
        <h3 className="text-base font-bold text-text-primary">Is there anything else we should know?</h3>
        <p className="text-sm text-text-secondary">Add a plan, a contract or a risk. Name it, then pick an amount or a percent. You can skip this step.</p>
      </div>
      {stale && <PlainMessage text={error} role="status" dir="auto" className="rounded-md border border-error/30 bg-error-bg px-3 py-1.5 text-sm text-error-fg" />}
      <table className="w-full text-start text-sm">
        <thead><tr><th>Name</th><th>How it works</th><th>Raises or lowers</th><th>Value</th><th>Applies to</th><th>Why (shown in the story)</th><th /></tr></thead>
        <tbody>
          {rows.map((r) => {
            const hit = echo.find((e) => e.id === r.id);
            return (
              <tr key={r.id} data-adjustment-row={r.id}>
                <td><input dir="auto" {...field(r, 'name')} value={r.name} placeholder="e.g. New branch network" onChange={(e) => edit(r.id, { name: e.target.value })} /></td>
                <td><select {...field(r, 'how')} value={r.how} onChange={(e) => edit(r.id, { how: e.target.value })}><option value="amt">Adds an amount per year</option><option value="pct">Changes by a percent</option></select></td>
                <td><select {...field(r, 'dir')} value={r.dir} onChange={(e) => edit(r.id, { dir: e.target.value })}><option value="up">Raises</option><option value="down">Lowers</option></select></td>
                <td className="whitespace-nowrap">
                  {r.how === 'amt' && <span>{symbolOf(currency)} </span>}
                  <input {...field(r, 'value', { className: `${cell} w-24` })} type="number" min="0" {...(r.how === 'pct' && r.dir === 'down' ? { max: '100' } : {})} value={r.value} onChange={(e) => edit(r.id, { value: Number(e.target.value) })} />
                  <span>{r.how === 'pct' ? ' %' : ' / yr'}</span>
                </td>
                <td><select {...field(r, 'to')} value={r.to} onChange={(e) => edit(r.id, { to: e.target.value })}><option value="total">The whole value</option>{r.to !== 'total' && !kinds.some((d) => d.id === r.to) && <option value={r.to}>{r.to} (not in this plan)</option>}{kinds.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}</select></td>
                <td><input dir="auto" {...field(r, 'why')} value={r.why} placeholder="optional" onChange={(e) => edit(r.id, { why: e.target.value })} /></td>
                <td>
                  <span data-adj-amount={r.id} className="me-2 tabular-nums">{stale ? '' : hit ? `${hit.amount >= 0 ? '+' : ''}${moneyText(currency, hit.amount)}` : 'not counted yet'}</span>
                  <button type="button" data-adj-remove={r.id} aria-label={`Remove ${r.name || 'this factor'}`} onClick={() => onAdjustments(removeAdjustment(rows, r.id))}><X size={14} aria-hidden="true" /></button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p><button type="button" data-adj-add="" disabled={rows.length >= MAX_ADJUSTMENTS} onClick={() => onAdjustments(addAdjustment(rows))}>+ Add a factor</button>{ADJUSTMENT_STARTERS.map((x) => <button key={x.key} type="button" data-adj-starter={x.key} disabled={rows.length >= MAX_ADJUSTMENTS || rows.some((r) => r.name === x.name)} onClick={() => onAdjustments(addStarterAdjustment(rows, x.key))} className="ms-2">+ {x.name}</button>)}</p>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-border px-3 py-2">
          <h4 className="text-sm font-bold text-text-primary">Value per year</h4>
          {!stale && yearly?.before_adjustments != null && <div data-adj-summary="" className="text-sm">Before your adjustments <b>{moneyText(currency, yearly.before_adjustments)}</b> → after <b>{moneyText(currency, yearly.total?.amount)}</b></div>}
        </div>
        <details className="rounded-lg border border-border px-3 py-2">
          <summary className="cursor-pointer text-sm font-bold text-text-primary">How the two options work</summary>
          <p className="text-sm text-text-secondary"><b>Adds an amount</b>: a sum each year, in your currency (a contract worth 40K a year). <b>Changes by a percent</b>: scales the value up or down (branch closures cut reach by 5%). A percent always multiplies and an amount always adds, so there is no "percent that adds" to guess about. Percents apply before amounts, on a kind first and then on the whole value, so the order of the rows never changes the result.</p>
        </details>
      </div>
    </div>
  );
}
