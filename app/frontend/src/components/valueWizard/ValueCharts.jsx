import { useRef } from 'react';
import ProjectionChart from '../value/ProjectionChart.jsx';
import ConfidenceMeter from './ConfidenceMeter.jsx';
import { moneyText, totalText } from '../../lib/valueWizard.js';
import { ICON_COMPONENTS } from '../../lib/iconComponents.js';
import { VERB_ICON, chartSetOf, dataShareOf, ragOf, rampShares, totalFormulaOf } from '../../lib/valueModel.js';

const DOT = { green: 'bg-ok', amber: 'bg-warning', red: 'bg-error' };
const TITLE = { loss_curve: 'Losses, with and without', ramp_curve: 'Revenue ramp', cost_waterfall: 'Cost steps', parts_bars: 'Yearly parts' };
const KindIcon = ({ verb }) => { const I = ICON_COMPONENTS[VERB_ICON[verb]]; return I ? <I aria-hidden="true" data-kind-icon={VERB_ICON[verb]} className="inline h-4 w-4 shrink-0 text-text-secondary" /> : null; };
const move = 'transition-[d,width,margin-inline-start] duration-300 ease-out motion-reduce:transition-none motion-reduce:duration-0'; // REQ-594g: 300 ms, off under prefers-reduced-motion

const RAG_WORD = { green: 'Good', amber: 'Check', red: 'Off range' }; // W65b: the color is never the only signal
const Dot = ({ rag }) => <span data-rag-dot={rag} className={`inline-block h-2 w-2 rounded-full ${DOT[rag]}`}><span className="sr-only">{RAG_WORD[rag]}: </span></span>;
const W = 120;
const H = 40;
const line = (ys, max) => ys.map((y, i) => `${i ? 'L' : 'M'}${(i * W) / 2} ${H - (H * Math.min(y, max)) / max}`).join(' ');

function Curve({ kind, ys, ys2, label, label2, max }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} preserveAspectRatio="none" className="h-8 w-full">
      <path d={line(ys, max)} fill="none" stroke="currentColor" strokeWidth="2" className={`text-error-fg ${move}`} data-curve={kind} />
      {ys2 && <path d={line(ys2, max)} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5 4" className={`text-ok-fg ${move}`} aria-label={label2} />}
    </svg>
  );
}

// REQ-594g: the set of charts for this use case's own value kinds (chartSetOf), each number with its RAG dot. Inline SVG and CSS transitions only.
// REQ-594g: the share of inputs read from data, with its RAG dot (14px, the wizard's text floor).
export function DataShare({ plan, answers, yearly, className = '', compact = false }) {
  const share = dataShareOf(totalFormulaOf({ plan, answers, yearly }).terms);
  return <p data-data-share={share} data-rag={ragOf('data_share', share)} title={`${Math.round(share * 100)}% of the inputs read from your data`} className={`flex items-center gap-1.5 text-sm text-text-secondary ${className}`}><Dot rag={ragOf('data_share', share)} />{Math.round(share * 100)}%{compact ? ' from data' : ' of the inputs read from your data'}</p>;
}

export default function ValueCharts({ useCase, plan, answers, yearly, range, wide = false, showShare = true, showConfidence = true, showParts = true, showHeading = true }) {
  const parts = (yearly?.parts || []).filter((p) => Number.isFinite(Number(p.amount)));
  if (!parts.length) return null;
  const currency = yearly?.total?.unit || answers?.currency;
  const total = Number(yearly.total?.amount);
  const ramp = rampShares(answers?.economics);
  const top = parts.reduce((a, p) => (p.amount > a.amount ? p : a), parts[0]);
  // REQ-594g: every chart is drawn against one fixed reference, so a bar or curve grows and shrinks with its input. The reference is the top of the review range,
  // or, with no review, the largest total seen in this dialog.
  const seen = useRef(0);
  seen.current = Math.max(seen.current, Math.abs(total) || 0, ...parts.map((p) => Math.abs(Number(p.amount))));
  const max = Math.max(Number(range?.high) || seen.current, 1);
  const share = (v) => Math.min(100, (100 * Math.abs(Number(v))) / max);
  let run = 0;
  const body = {
    loss_curve: <Curve max={max} kind="loss_curve" ys={ramp.map(() => top.amount)} ys2={ramp.map((r) => top.amount * (1 - r))} label={`Loss a year without the use case ${moneyText(currency, top.amount)}, with it ${moneyText(currency, top.amount * (1 - ramp[ramp.length - 1]))} in year 3`} label2="With" />,
    ramp_curve: <Curve max={max} kind="ramp_curve" ys={ramp.map((r) => top.amount * r)} label={`Revenue by year, up to ${moneyText(currency, top.amount * ramp[ramp.length - 1])} in year 3`} />,
    cost_waterfall: (
      <div className="space-y-0.5">
        {parts.map((p) => { const start = run; run += Number(p.amount); return (
          <div key={p.id} role="img" aria-label={`${p.label} ${moneyText(currency, p.amount)}`} className="flex h-3 items-center rounded-sm bg-bg-subtle"><span className={`block h-full bg-ok ${move}`} style={{ marginInlineStart: `${(100 * start) / max}%`, width: `${Math.max(2, share(p.amount))}%` }} /></div>
        ); })}
      </div>
    ),
    parts_bars: (
      <div className="space-y-0.5">
        {parts.map((p) => (
          <div key={p.id} data-chart-bar={p.id} className="flex items-center gap-2 text-sm">
            <span className="flex w-28 shrink-0 items-center gap-1 text-text-secondary" title={p.label}><KindIcon verb={p.verb} /><span className="truncate">{p.label}</span></span>
            <span className="h-3 min-w-0 flex-1 overflow-hidden rounded-sm bg-bg-subtle"><span className={`block h-full bg-db-red ${move}`} style={{ width: `${Math.max(2, share(p.amount))}%` }} /></span>
            <span className="flex w-20 shrink-0 items-center justify-end gap-1 font-semibold tabular-nums"><Dot rag={ragOf('amount', p.amount, range && { low: 0, high: range.high })} />{moneyText(currency, p.amount)}</span>
          </div>
        ))}
      </div>
    ),
    projection_bars: <ProjectionChart projection={yearly.projection} economics={answers?.economics} currency={currency} showPayback={false} embedded />,
  };
  const rag = ragOf('amount', total, range);
  const kinds = chartSetOf({ plan, yearly }).filter((k) => showParts || k !== 'parts_bars');
  return (
    <div data-value-charts="" className="min-w-0 space-y-1">
      <p data-value-total="" data-rag={rag} hidden={Boolean(wide)} className={`flex items-center gap-1.5 text-lg font-extrabold tabular-nums text-text-primary`}><Dot rag={rag} />{totalText(yearly)}<span className="text-sm font-normal text-text-secondary"> per year</span></p>
      {showConfidence && answers?.confidence && <p data-chart-confidence="" className="-ms-4 text-sm text-text-primary"><ConfidenceMeter level={answers.confidence} /></p>}
      {showShare && <DataShare plan={plan} answers={answers} yearly={yearly} />}
      {showHeading && kinds.some((k) => k !== 'projection_bars') && <h4 data-chart-heading="" className="flex items-center gap-1.5 text-sm font-semibold text-text-primary"><KindIcon verb={top.verb} /><span className="min-w-0 truncate" title={`${useCase ? `${useCase}: ` : ''}${kinds.filter((k) => TITLE[k]).map((k) => TITLE[k]).join(', ')}, mostly ${top.label}`}>{useCase ? `${useCase} ` : ''}<span className="font-normal text-text-secondary">({top.label})</span></span></h4>}
      <div className={wide ? 'grid items-stretch gap-1.5' : 'space-y-1.5'} style={wide ? { gridTemplateColumns: wide === true ? kinds.map((k) => (k === 'projection_bars' ? 'minmax(0, 1.6fr)' : 'minmax(0, 1fr)')).join(' ') : `repeat(${wide}, minmax(0, 1fr))` } : undefined}>
      {kinds.map((kind) => (
        <section key={kind} data-chart-kind={kind} aria-label={TITLE[kind]} title={TITLE[kind]} className={`min-w-0 ${kind === 'projection_bars' ? '' : 'rounded-lg border border-border px-3 py-1'}`} style={wide === 2 && kind === 'projection_bars' ? { gridColumn: '1 / -1' } : undefined}>
          {body[kind]}
        </section>
      ))}
      </div>
    </div>
  );
}
