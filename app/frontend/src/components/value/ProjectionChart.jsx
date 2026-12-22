import { moneyText } from '../../lib/valueWizard.js';
import { projectionRows, ragOf } from '../../lib/valueModel.js';

const DOT = { green: 'bg-ok', amber: 'bg-warning', red: 'bg-error' };
export const paybackText = (n) => (Number.isFinite(Number(n)) && n != null ? `${n} ${Number(n) === 1 ? 'month' : 'months'}` : 'Not within 3 years');

// REQ-594f (embedded: the copy inside ValueCharts, without the page's hooks): Y1-Y3 bars with the low-high whisker and a CAPEX / OPEX strip under each. Amounts are the server's projection; payback shows once a cost is typed.
export default function ProjectionChart({ projection, economics, currency, showPayback = true, embedded = false, fill = false }) {
  const rows = projectionRows(projection, economics);
  const years = projection?.years || [];
  const max = Math.max(1, ...years.map((y) => Number(y.high) || 0), ...rows.map((r) => r.capex + r.opex));
  const pct = (v) => `${Math.min(100, (100 * (Number(v) || 0)) / max)}%`;
  const payback = !projection || projection.gross_only ? undefined : projection.payback_months;
  return (
    <section {...(embedded ? {} : { 'data-projection-chart': '' })} aria-label="Value over 3 years" className={`min-w-0 space-y-1 rounded-lg border border-border px-3 py-1.5${fill ? ' flex flex-1 flex-col' : ''}`}>
      <div className={`grid grid-cols-3 gap-2${fill ? ' flex-1' : ''}`}>
        {rows.map((r, i) => (
          <div key={r.year} {...(embedded ? {} : { 'data-projection-bar': r.year, 'data-projection-year': r.year })} className={`min-w-0 text-sm${fill ? ' flex flex-col' : ''}`}>
            <p className="font-semibold text-text-secondary">{`Y${r.year}`}</p>
            <div data-projection-plot="" className={`relative rounded-sm bg-bg-subtle ${fill ? 'min-h-8 flex-1' : 'h-8'}`}>
              <span className="absolute inset-x-1 bottom-0 bg-ok transition-[height,width] duration-300" style={{ height: pct(r.gross) }} />
              <span aria-hidden="true" className="absolute start-1/2 w-px bg-text-secondary transition-[height,width] duration-300" style={{ bottom: pct(years[i].low), height: `calc(${pct(years[i].high)} - ${pct(years[i].low)})` }} />
            </div>
            <p className="font-extrabold tabular-nums text-text-primary">{moneyText(currency, r.gross)}</p>
            <p className="text-text-secondary">{moneyText(currency, years[i].low)} to {moneyText(currency, years[i].high)}</p>
            <div className="flex h-2 overflow-hidden rounded-sm bg-bg-subtle" title="CAPEX and OPEX">
              <span className="bg-error transition-[height,width] duration-300" style={{ width: pct(r.capex) }} />
              <span className="bg-warning transition-[height,width] duration-300" style={{ width: pct(r.opex) }} />
            </div>
            <p className="tabular-nums text-text-secondary">CAPEX {moneyText(currency, r.capex)} · OPEX {moneyText(currency, r.opex)}</p>
            <p className="tabular-nums text-text-primary">Net {moneyText(currency, r.net)}</p>
          </div>
        ))}
      </div>
      {showPayback && payback !== undefined && (
        <p data-payback="" data-rag={ragOf('payback', payback)} className="flex items-center gap-1.5 text-sm font-semibold text-text-primary">
          <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${DOT[ragOf('payback', payback)]}`} />Payback {paybackText(payback)}
        </p>
      )}
    </section>
  );
}
