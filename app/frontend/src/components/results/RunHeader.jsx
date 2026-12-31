import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { RunValueTotal, RunValueKinds, CountNotes, RUN_VALUE_LABEL } from '../ValueTotalsPanel';
import { ConsultantHours } from '../ConsultantHours';
import ValueDisclaimer from '../ValueDisclaimer';
import { moneyText } from '../ValueBox';
import { STATUS_LABELS, statusCounts, whyRows } from '../../lib/valueLabels';
import { VALUE_HIGH, VALUE_LOW } from '../../lib/valueBulk';
import { metricStyle } from '../../lib/metricStyle';
import StatBox from '../StatBox';
import RunDownloadMenu from './RunDownloadMenu';
import { consultantPrefs, consultantSaved, CONSULTANT_DEFAULTS } from '../../lib/consultantSaved';

// REQ-609: the Review run header. Row 1: the run name, its date and Refresh on the left, the counts on the right. Row 2: three cards of one
// size, the business value at stake, the discovery effort saved; each opens its own breakdown (value by kind; the hours, editable).
const LINK = 'inline-flex min-h-6 items-center gap-1 rounded-sm text-sm font-medium text-info-fg underline hover:text-text-primary';
const CARD = 'flex min-w-0 flex-col rounded-xl border border-border bg-surface px-4 py-3.5';
const CAP = 'text-caption font-semibold uppercase tracking-[0.06em] text-text-secondary';

function Tile({ metric }) {
  const s = metricStyle(metric);
  return <span data-metric-tile={metric} className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ring-1 ring-inset ${s.tile}`}><s.icon size={14} className={s.fg} aria-hidden /></span>;
}

// C47-CUJ-B-BUG-02: the Why? rows add up to the header total (Reviewed + Provisional - not counted = Total).
const WHY_LABEL = {
  calculated: () => STATUS_LABELS.calculated,
  estimated: () => STATUS_LABELS.estimated,
  measured: () => 'Measured',
  outside: (r) => `Not counted: ${r.n} outside ${moneyText(r.currency, VALUE_LOW)} to ${moneyText(r.currency, VALUE_HIGH)}`,
  shared: (r) => `Counted once: ${r.n} shared`,
  review: (r) => `Scaled down by the run review: ${r.n}`,
  total: () => 'Total',
};

function ValueCard({ value, why, setWhy, live, loading }) {
  const calculated = Number(value?.n_calculated) > 0 && !(Number(value?.n_estimated) > 0);
  return (
    <div aria-label={RUN_VALUE_LABEL} role="group" data-run-value="" data-run-value-box="" data-metric="value" className={`${CARD} ${metricStyle('runValue').box}`}>
      <span className={`${CAP} flex items-center gap-2`}><Tile metric="value" />{RUN_VALUE_LABEL} · per year</span>
      <span className="my-0.5 text-[28px] font-extrabold leading-tight tabular-nums text-db-red-fg">{loading ? <span data-run-value-state="loading" className="inline-flex items-center gap-1.5 text-text-secondary"><Loader2 size={20} className="shrink-0 motion-safe:animate-spin" aria-hidden />Calculating…</span> : <RunValueTotal value={value} neutral separate />}</span>
      <span className="text-caption text-text-secondary">
        <span data-run-dot="" aria-hidden="true" className={`me-1.5 inline-block h-2 w-2 rounded-full ${calculated ? 'bg-success-fg' : 'bg-warning-fg'}`} />
        {!loading && statusCounts(value?.n_calculated ?? 0, value?.n_estimated ?? 0)}
        {live ? <span data-run-value-live-note="" className="block">Provisional: still changing while values are worked out</span> : <span aria-hidden="true" className="block h-4" />}
      </span>
      <RunValueKinds value={value} className="mt-1 text-caption text-text-secondary" separate />
      <CountNotes run={value || {}} />
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
        <span className="text-caption text-text-secondary">An estimate, not a promise. <button data-variant="secondary" type="button" aria-expanded={why} onClick={() => setWhy(!why)} className={LINK}>Why?</button></span>
      </div>
      {why && <div className="mt-2"><ValueDisclaimer /></div>}
      {why && (
        <table data-value-by-kind="" className="mt-3 w-full border-t border-border text-sm tabular-nums">
          <thead><tr className="text-caption text-text-secondary"><th scope="col" className="py-1 text-start font-semibold">Kind</th><th scope="col" className="text-end font-semibold">Per year</th></tr></thead>
          <tbody>
            {whyRows(value?.totals, value?.not_counted, value?.excluded).map((r) => (
              <tr key={`${r.currency}:${r.kind}`} data-why-row={r.kind} className={`border-t border-border ${r.kind === 'total' ? 'font-bold' : ''}`}>
                <td className="py-1">{`${WHY_LABEL[r.kind](r)} (${r.currency})`}</td>
                <td className="text-end">{r.amount < 0 ? `-${moneyText(r.currency, -r.amount)}` : moneyText(r.currency, r.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function ConsultantCard({ counts }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => consultantPrefs().overrides);
  const got = consultantSaved(counts, draft);
  return (
    <div aria-label="Discovery effort saved" role="group" data-consultant-saved="" data-metric="saved" className={`${CARD} ${metricStyle('saved').box}`}>
      <span className={`${CAP} flex items-center gap-2 text-text-primary`}><Tile metric="saved" />Discovery effort saved · this run</span>
      <button data-variant="secondary" type="button" data-consultant-open="" aria-expanded={open} aria-label="Discovery cost: show the hours" onClick={() => setOpen(!open)} className="my-0.5 self-start rounded-md text-start text-[28px] font-extrabold leading-tight tabular-nums text-success-fg underline decoration-dotted underline-offset-4">{moneyText(CONSULTANT_DEFAULTS.currency, got.amount)}</button>
      <span className="text-caption text-text-primary">{`${got.hours} hours at ${moneyText(CONSULTANT_DEFAULTS.currency, got.rate_per_hour)} an hour`}</span>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
        <span className="text-caption text-text-primary">Typical rates. <button data-variant="secondary" type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={LINK}>See the hours</button> to change them.</span>
      </div>
      {open && <ConsultantHours counts={counts} onDraft={setDraft} className="mt-3 border-t border-border pt-3" />}
    </div>
  );
}

export default function RunHeader({ tabs, title, business, dateText, badge, onChangeRun, stats, value, counts, sessionId, session, settings, live, valueLoading }) {
  const showConsultant = consultantPrefs().enabled && counts?.mvps !== null; // c35: no figure until the MVP count has loaded, so it never reads low then jumps
  const [why, setWhy] = useState(false);
  return (
    <section aria-label="This run" data-run-box="" className="mb-3 mt-4 rounded-2xl border border-border bg-surface px-6 py-5">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
        <div data-run-heading="" className="min-w-0">
          <p className={CAP}>This run</p>
          <div className="flex flex-wrap items-end gap-x-6 gap-y-1">
            <h2 className="text-xl font-bold tracking-tight text-text-primary sm:text-2xl" title={title || undefined}>{title}</h2>
            {tabs && <div data-run-tabs="" className="min-w-0">{tabs}</div>}
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-text-secondary">
            <span data-run-business="">{business}</span>
            {dateText && <span>· {dateText}</span>}
            {badge}
            <span aria-hidden="true">·</span>
            <button data-variant="secondary" type="button" aria-label={`Refresh: change run ${title}`} title="Switch to another run" onClick={onChangeRun} className={LINK}>Refresh</button>
          </p>
          {settings && sessionId && <div className="mt-2"><RunDownloadMenu sessionId={sessionId} session={session} settings={settings} label={`Download run ${title}`} /></div>}
        </div>
        <dl className="flex gap-4 sm:gap-8">
          {stats.map(([label, n, metric]) => metric ? <StatBox key={label} metric={metric} label={label} value={n} hooks={{ 'data-run-stat': '' }} /> : (
            <div key={label} data-run-stat="">
              <dt className={CAP}>{label}</dt>
              <dd className="mt-0.5 text-[22px] font-bold tabular-nums text-text-primary">{n}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div data-run-total-value="" data-run-header-value="" className={`mt-4 grid grid-cols-1 items-stretch gap-4 ${showConsultant ? 'md:grid-cols-2' : 'md:grid-cols-1'}`}>
        <ValueCard value={value} why={why} setWhy={setWhy} live={live} loading={valueLoading} />
        {showConsultant && <ConsultantCard counts={counts} />}
      </div>
    </section>
  );
}
