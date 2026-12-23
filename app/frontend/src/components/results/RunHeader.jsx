import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { RunValueTotal, RunValueKinds, CountNotes } from '../ValueTotalsPanel';
import { ConsultantHours } from '../ConsultantHours';
import ValueDisclaimer from '../ValueDisclaimer';
import { moneyText } from '../ValueBox';
import { statusCounts } from '../../lib/valueLabels';
import { metricStyle } from '../../lib/metricStyle';
import StatBox from '../StatBox';
import RunDownloadMenu from './RunDownloadMenu';
import { consultantPrefs, consultantSaved, CONSULTANT_DEFAULTS } from '../../lib/consultantSaved';

// REQ-609: the Review run header. Row 1: the run name, its date and Refresh on the left, the counts on the right. Row 2: three cards of one
// size, the business value at stake, the expected ROI and the discovery effort saved; each opens its own breakdown (value by kind; the hours, editable).
const LINK = 'inline-flex min-h-6 items-center gap-1 rounded-sm text-sm font-medium text-info-fg underline hover:text-text-primary';
const CARD = 'flex min-w-0 flex-col rounded-xl border border-border bg-surface px-4 py-3.5';
const CAP = 'text-caption font-semibold uppercase tracking-[0.06em] text-text-secondary';

function Toggle({ open, onClick, children }) {
  const Chevron = open ? ChevronUp : ChevronDown;
  return <button type="button" aria-expanded={open} onClick={onClick} className={LINK}>{children}<Chevron size={14} aria-hidden /></button>;
}

function Tile({ metric }) {
  const s = metricStyle(metric);
  return <span data-metric-tile={metric} className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ring-1 ring-inset ${s.tile}`}><s.icon size={14} className={s.fg} aria-hidden /></span>;
}

function ValueCard({ value, why, setWhy, live }) {
  const calculated = !live && Number(value?.n_calculated) > 0 && !(Number(value?.n_estimated) > 0);
  return (
    <div aria-label="Business value at stake" role="group" data-run-value="" data-run-value-box="" data-metric="value" {...(live ? { 'data-run-value-live': '' } : {})} className={`${CARD} ${metricStyle('value').box}`}>
      <span className={`${CAP} flex items-center gap-2`}><Tile metric="value" />Business value at stake · per year</span>
      <span className="my-0.5 text-[28px] font-extrabold leading-tight tabular-nums text-db-red-fg"><RunValueTotal value={value} neutral /></span>
      <span className="text-caption text-text-secondary">
        <span data-run-dot="" aria-hidden="true" className={`me-1.5 inline-block h-2 w-2 rounded-full ${calculated ? 'bg-success-fg' : 'bg-warning-fg'}`} />
        {`${calculated ? 'Calculated' : 'Provisional'}: ${statusCounts(value?.n_calculated ?? 0, value?.n_estimated ?? 0)}`}
        {live && <span data-run-value-live-note="" className="block">Still changing while values are worked out</span>}
      </span>
      <RunValueKinds value={value} className="mt-1 text-caption text-text-secondary" />
      <CountNotes run={value || {}} />
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
        <span className="text-caption text-text-secondary">An estimate, not a promise. <button type="button" aria-expanded={why} onClick={() => setWhy(!why)} className={LINK}>Why?</button></span>
      </div>
      {why && <div className="mt-2"><ValueDisclaimer /></div>}
      {why && (
        <table data-value-by-kind="" className="mt-3 w-full border-t border-border text-sm tabular-nums">
          <thead><tr className="text-caption text-text-secondary"><th scope="col" className="py-1 text-start font-semibold">Kind</th><th scope="col" className="text-end font-semibold">Per year</th></tr></thead>
          <tbody>
            {(value?.totals || []).flatMap((t) => [['Calculated', t.calculated], ['Estimated', t.estimated], ['Total', t.amount]].filter(([, v]) => v != null)
              .map(([kind, v]) => <tr key={`${t.currency}:${kind}`} className={`border-t border-border ${kind === 'Total' ? 'font-bold' : ''}`}><td className="py-1">{`${kind} (${t.currency})`}</td><td className="text-end">{moneyText(t.currency, v)}</td></tr>))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function RoiCard({ roi }) {
  const [open, setOpen] = useState(false);
  const has = roi?.roi !== null && roi?.roi !== undefined;
  const cur = roi?.currency || CONSULTANT_DEFAULTS.currency;
  return (
    <div aria-label="Expected ROI" role="group" data-run-roi="" className={CARD}>
      <span className={CAP}>Expected ROI · 3 years</span>
      <span className="my-0.5 text-[28px] font-extrabold leading-tight tabular-nums text-text-primary">{has ? `${Math.round(roi.roi * 100).toLocaleString('en-US')}%` : 'No cost yet'}</span>
      <span className="text-caption text-text-secondary">{has ? `If you build the ${roi.total} use cases that meet the quality bar` : `None of ${roi?.total ?? 0} has a cost to return against`}</span>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
        <span className="text-caption text-text-secondary">{has ? `${roi.costed} of ${roi.total} have a cost; ${roi.left_out} left out.` : 'Use cases that meet the quality bar.'}</span>
        {has && <Toggle open={open} onClick={() => setOpen(!open)}>See the sums</Toggle>}
      </div>
      {open && has && (
        <p data-roi-sums="" className="mt-3 border-t border-border pt-3 text-sm tabular-nums text-text-primary">
          {`Value ${moneyText(cur, roi.value)} - cost ${moneyText(cur, roi.cost)} = ${moneyText(cur, roi.value - roi.cost)}`}<br />
          {`ROI = (value - cost) / cost = ${moneyText(cur, roi.value - roi.cost)} / ${moneyText(cur, roi.cost)}`}
        </p>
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
      <span className={`${CAP} flex items-center gap-2`}><Tile metric="saved" />Discovery effort saved · this run</span>
      <span className="my-0.5 text-[28px] font-extrabold leading-tight tabular-nums text-success-fg">{moneyText(CONSULTANT_DEFAULTS.currency, got.amount)}</span>
      <span className="text-caption text-text-secondary">{`${got.hours} hours at ${moneyText(CONSULTANT_DEFAULTS.currency, got.rate_per_hour)} an hour`}</span>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
        <span className="text-caption text-text-secondary">Typical rates. <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={LINK}>See the hours</button> to change them.</span>
      </div>
      {open && <ConsultantHours counts={counts} onDraft={setDraft} className="mt-3 border-t border-border pt-3" />}
    </div>
  );
}

export default function RunHeader({ title, business, dateText, badge, onChangeRun, stats, value, counts, roi, sessionId, session, settings, live = false }) {
  const showConsultant = consultantPrefs().enabled;
  const [why, setWhy] = useState(false);
  return (
    <section aria-label="This run" data-run-box="" className="mb-3 mt-4 rounded-2xl border border-border bg-surface px-6 py-5">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3">
        <div data-run-heading="" className="min-w-0">
          <p className={CAP}>This run</p>
          <h2 className="text-xl font-bold tracking-tight text-text-primary sm:text-2xl" title={title || undefined}>{title}</h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-text-secondary">
            <span data-run-business="">{business}</span>
            {dateText && <span>· {dateText}</span>}
            {badge}
            <span aria-hidden="true">·</span>
            <button type="button" aria-label={`Refresh: change run ${title}`} title="Switch to another run" onClick={onChangeRun} className={LINK}>Refresh</button>
          </p>
          {settings && sessionId && <div className="mt-2"><RunDownloadMenu sessionId={sessionId} session={session} settings={settings} label={`Download run ${title}`} /></div>}
        </div>
        <dl className="flex gap-8">
          {stats.map(([label, n, metric]) => metric ? <StatBox key={label} metric={metric} label={label} value={n} hooks={{ 'data-run-stat': '' }} /> : (
            <div key={label} data-run-stat="">
              <dt className={CAP}>{label}</dt>
              <dd className="mt-0.5 text-[22px] font-bold tabular-nums text-text-primary">{n}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div data-run-total-value="" data-run-header-value="" className={`mt-4 grid grid-cols-1 items-stretch gap-4 ${showConsultant ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
        <ValueCard value={value} why={why} setWhy={setWhy} live={live} />
        <RoiCard roi={roi} />
        {showConsultant && <ConsultantCard counts={counts} />}
      </div>
    </section>
  );
}
