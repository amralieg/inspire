import { useEffect, useRef, useState } from 'react';
import { CircleDollarSign, Clock, ShieldCheck, TrendingUp } from 'lucide-react';
import { SOURCE_TAGS, adjustmentText, polishOk } from '../../lib/valueStory.js';
import { figureText, moneyText, unitOf } from '../../lib/valueWizard.js';
import StepEconomics, { paybackText } from './StepEconomics.jsx';
import StepMacro from './StepMacro.jsx';

const INPUT = 'w-20 rounded-md border border-border px-1.5 py-0.5 text-end text-sm tabular-nums';

// REQ-451: every typed number shows its unit (%, the run's currency, hours or the count noun), the one the sliders use.
const Unit = ({ p, currency }) => <span data-param-unit="" className="shrink-0 self-center text-sm text-text-secondary">{unitOf(p, currency)}</span>;

// FX-106: a compact two-line cell (label, then tag, value and owner) in a grid, so all the parameters fit the dialog body without a scroll.
function ParamRow({ p, currency, onValue, onOwner }) {
  const many = Array.isArray(p.value);
  return (
    <li data-param={p.id} className={`flex min-w-0 flex-col gap-0.5 rounded-lg border border-border px-2 py-1${many ? ' col-span-2' : ''}`}>
      <p title={[p.label, p.note].filter(Boolean).join(': ')} className="line-clamp-1 text-sm font-semibold leading-tight text-text-primary">
        {p.label}{p.note && <span className="font-normal text-text-secondary">{`: ${p.note}`}</span>}
      </p>
      <div className="flex items-center gap-1">
        <span data-source-tag="" className="shrink-0 rounded-md bg-bg-subtle px-1.5 py-0.5 text-sm font-bold text-text-secondary">{SOURCE_TAGS[p.source]}</span>
        {many ? (
          <span className="flex gap-1">{p.value.map((v, i) => (
            <input key={i} type="number" aria-label={`${p.label}, year ${i + 1}`} value={v} className="w-14 rounded-md border border-border px-1 py-0.5 text-end text-sm tabular-nums"
              onChange={(e) => onValue(p.id, p.value.map((x, j) => (j === i ? Number(e.target.value) : x)))} />))}<Unit p={p} currency={currency} /></span>
        ) : p.adjustment ? (
          <span data-param-adjustment="" className="w-20 shrink-0 text-end text-sm font-semibold tabular-nums">{adjustmentText({ ...p, how: p.kind === 'pct' ? 'pct' : 'amt' }, currency)}</span>
        ) : p.source === 'data' ? (
          <span data-from-data="" className="w-20 shrink-0 text-end text-sm font-semibold tabular-nums">{figureText(p.kind, p.value, currency) || '...'}</span>
        ) : (
          <input type="number" min={0} step="any" aria-label={p.label} value={p.value ?? ''} className={INPUT}
            onChange={(e) => e.target.value !== '' && onValue(p.id, Number(e.target.value))} />
        )}
        {!p.adjustment && p.source !== 'data' && !many && <Unit p={p} currency={currency} />}
        <input dir="auto" type="text" aria-label={`Owner of ${p.label}`} placeholder="Owner" value={p.owner || ''} onChange={(e) => onOwner(p.id, e.target.value)}
          className="min-w-0 flex-1 rounded-md border border-border px-1.5 py-0.5 text-sm" />
      </div>
    </li>
  );
}

// REQ-544: the Value story page shows the draft and the parameter table (pages 'draft' and 'params'). Controlled: story is storyOf(...), params is
// paramsOf(...) with the owners in. onValue(id, value) and onOwner(id, text) edit the parameters. The terms and the one save are on the Terms page.
const trustOf = (params) => {
  const data = params.filter((p) => p.source === 'data').length;
  const share = params.length ? data / params.length : 0;
  return { label: share >= 0.5 ? 'Good' : share >= 0.25 ? 'Fair' : 'Low', note: `${data} of ${params.length} numbers come from your data.` };
};

// REQ-1542 option A: the value page leads with one big yearly number and three plain tiles (pays back, profit over 3 years, how much we trust it).
function ValueSummary({ projection, params, currency }) {
  const years = projection?.years || [];
  const full = years.length ? years[years.length - 1].likely : null;
  const net = !projection || projection.gross_only ? null : projection.net_3y;
  const trust = trustOf(params);
  const tiles = [
    ['payback', 'Pays back in', Clock, !projection || projection.gross_only ? 'Add a cost' : paybackText(projection.payback_months)],
    ['profit', 'Profit over 3 years', TrendingUp, net == null ? 'Add a cost' : moneyText(currency, net)],
    ['trust', 'How much we trust it', ShieldCheck, trust.label],
  ];
  return (
    <section data-story-summary="" aria-label="Value summary" className="space-y-1">
      <div className="flex items-center gap-2"><CircleDollarSign size={24} className="shrink-0 text-text-secondary" aria-hidden="true" />
        <p data-story-big="" className="text-3xl font-extrabold tabular-nums text-text-primary">{full == null ? 'Not calculated yet' : `${moneyText(currency, full)} a year`}</p></div>
      <div className="grid grid-cols-3 gap-1">
        {tiles.map(([id, k, Icon, v]) => (
          <div key={id} data-story-tile={id} className="rounded-lg border border-border px-3 py-1">
            <p className="text-sm text-text-secondary"><Icon size={14} className="me-1 inline align-[-2px] text-text-secondary" aria-hidden="true" />{k}</p>
            <p className="text-lg font-extrabold text-text-primary">{v}</p>
            {id === 'trust' && <p className="text-sm text-text-secondary">{trust.note}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

const FOLD = 'rounded-lg border border-border px-3 py-1';
const FOLD_TITLE = 'cursor-pointer text-sm font-semibold text-text-primary';
export function Fold({ id, title, children }) {
  const [seen, setSeen] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => { if (open) ref.current?.scrollIntoView?.({ block: 'nearest' }); }, [open]);
  return (
    <details ref={ref} data-story-fold={id} className={`${FOLD} open:col-span-2`} onToggle={(e) => { setOpen(e.currentTarget.open); if (e.currentTarget.open) setSeen(true); }}>
      <summary className={FOLD_TITLE}>{title}</summary>
      <div className="mt-2">{seen && children}</div>
    </details>
  );
}

export default function StepStory({ page, story, polish, params, currency, onValue, onOwner, projection, plan, answers, yearly, onPlan, get, post, inspireDatabase, warehouseId, macroPage, onMacroPage, onEconomics, onCredit, onConfidence }) {
  if (page === 'folds') {
    const eco = { answers, currency, projection: yearly?.projection, onEconomics, onCredit, onConfidence };
    return (
      <div data-wizard-page="story:folds" className="grid grid-cols-2 gap-1">
        <Fold id="ramp-cost" title="Ramp and cost">
          <StepEconomics page="ramp" bare {...eco} />
          <StepEconomics page="cost" bare {...eco} />
        </Fold>
        <Fold id="credit" title="Share caused by this use case"><StepEconomics page="credit" {...eco} /></Fold>
        <Fold id="confidence" title="Confidence"><StepEconomics page="confidence" {...eco} /></Fold>
        <Fold id="market-data" title="Market data">
          <StepMacro plan={plan} onPlan={onPlan} get={get} post={post} inspireDatabase={inspireDatabase} warehouseId={warehouseId} page={macroPage} onPage={onMacroPage} />
        </Fold>
      </div>
    );
  }
  const polished = polishOk(story.text, polish) ? polish : null;
  if (page === 'draft') {
    return (
      <div data-wizard-page="story:draft" className="space-y-2">
        <ValueSummary projection={projection} params={params} currency={currency} />
        <h3 data-story-headline="" className="text-lg font-extrabold text-text-primary">{story.headline}</h3>
        <ul className="grid grid-cols-2 gap-1">
          {story.lines.map((l) => (
            <li key={l.label} data-story-line={l.label} className="rounded-lg border border-border px-3 py-0.5 text-sm leading-tight text-text-primary">
              <span className="font-semibold">{l.label}</span>: {l.text}
            </li>
          ))}
        </ul>
        {polished && <p data-story-polish="" className="rounded-lg border border-border bg-bg-subtle px-3 py-1.5 text-sm text-text-primary">{polished}</p>}
      </div>
    );
  }
  return (
    <div data-wizard-page="story:params" className="space-y-2">
      <p className="text-sm text-text-secondary">Every number behind the story, where it came from and who owns it. Changing a value clears the approval.</p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-1">{params.map((p) => <ParamRow key={p.id} p={p} currency={currency} onValue={onValue} onOwner={onOwner} />)}</ul>
    </div>
  );
}
