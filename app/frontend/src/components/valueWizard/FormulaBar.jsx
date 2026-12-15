import { useRef } from 'react';
import { factorsOf, moneyText, partOf, countText } from '../../lib/valueWizard.js';
import { totalFormulaOf } from '../../lib/valueModel.js';
import { adjustmentLine } from '../../lib/valueStory.js';

// REQ-773/776: the whole value as boxes under the title on every step and on the story. Presentation only: every number is the server's
// (plan, answers, yearly); a box shows `?` until its step is reached, and Edit jumps to the step that made the number.
const partId = (f) => (f.id === 'economic_trend' ? f.id : `factor_${f.id}`);
const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : null);
const STEP_KEYS = ['data', 'kinds'];

export const defaultSteps = (plan, answers) => [...STEP_KEYS, ...(plan?.drivers || []).filter((d) => answers?.drivers?.[d.id]?.on).map((d) => `kind:${d.id}`), 'market', 'adjustments', 'economics', 'story', 'terms'];

export function formulaBoxesOf({ plan, answers, yearly, status, steps, current, scopeRows }) {
  const order = steps || defaultSteps(plan, answers);
  const at = order.indexOf(current);
  const y = status === 'error' ? null : yearly;
  const cur = y?.currency || answers?.currency;
  const money = (n) => (num(n) === null ? 'Not set' : moneyText(cur, n));
  const box = (id, label, text, sub, source, step, focus) => {
    const i = order.indexOf(step);
    const reached = i >= 0 && i <= at;
    return { id, label, text: reached ? text : '?', sub: reached ? sub : `step ${new Set(order.slice(0, i + 1).map((k) => (k.startsWith('kind:') ? 'kind' : k))).size}`, source, step, ...(focus ? { focus } : {}), reached };
  };
  const vol = totalFormulaOf({ plan, answers, yearly: y, rows: scopeRows }).terms[0];
  const boxes = [box('volume', 'Records counted', vol.pending ? 'counting…' : vol.value === null ? 'Not set' : countText(vol.value), `${plan?.case_noun || 'record'}s ${vol.inScope ? 'in scope' : 'a year'}`, vol.source, 'data')];
  for (const d of (plan?.drivers || []).filter((x) => answers?.drivers?.[x.id]?.on)) {
    const part = partOf(y, d.id);
    boxes.push(box(d.id, d.label, money(part?.amount), part?.base_amount !== undefined && part?.base_amount !== null ? 'adjusted by you' : d.verb || '', answers.drivers[d.id].source || 'input', `kind:${d.id}`, d.id));
  }
  const on = factorsOf(plan).filter((f) => answers?.economic_factors?.[f.id]?.on);
  if (on.length) {
    const sum = on.reduce((s, f) => s + (num(partOf(y, partId(f))?.amount) || 0), 0);
    boxes.push(box('market', 'Market factors', y ? money(sum) : 'Not set', on.map((f) => f.label).join(', '), 'assumption', 'market'));
  }
  const adj = y?.adjustments;
  const rows = Array.isArray(adj) ? adj : [];
  boxes.push(box('adjustments', 'Your adjustments', !y ? 'Not set' : rows.length ? rows.map((r) => adjustmentLine(r, cur)).join(' ') : 'none', rows.length ? `${rows.length} added by you` : 'optional', 'user', 'adjustments'));
  const before = num(y?.before_adjustments);
  boxes.push(box('value', 'Value / year', money(y?.total?.amount), before === null ? 'full effect' : `before your adjustments ${moneyText(cur, before)}`, 'calculated', 'adjustments'));
  const years = y?.projection?.years || [];
  const p = y?.projection;
  const sub = ['after ramp-up', num(p?.payback_months) !== null && `payback ${p.payback_months} months`].filter(Boolean).join(', ');
  boxes.push(box('three_years', 'Over 3 years', years.length ? money(years.reduce((s, r) => s + (num(r.likely) || 0), 0)) : 'Not set', sub, 'calculated', 'economics'));
  return boxes;
}

export default function FormulaBar({ plan, answers, yearly, status, steps, current, onEdit, scopeRows }) {
  const boxes = formulaBoxesOf({ plan, answers, yearly, status, steps, current, scopeRows });
  const seen = useRef({});
  const last = useRef('');
  for (const b of boxes) { if (seen.current[b.id] !== undefined && seen.current[b.id] !== b.text) last.current = b.id; seen.current[b.id] = b.text; }
  return (
    // c34_fit: one row on every step (no wrap), so the wizard body keeps its height; a long line is cut with its full text in the title.
    <div data-value-formula-bar="" className="flex items-stretch gap-1 text-sm leading-4 tabular-nums">
      {boxes.map((b) => (
        <div key={b.id} data-formula-box={b.id} data-term-source={b.source} data-reached={String(b.reached)} title={`${b.label}: ${b.text}, ${b.sub}`} className={`flex min-w-0 flex-1 flex-col rounded border border-border px-1.5 py-0.5 transition-colors duration-300 ${last.current === b.id ? 'bg-warning-bg' : ''}`}>
          <span className="truncate text-text-secondary">{b.label}</span>
          <b className="truncate text-sm text-text-primary">{b.text}</b>
          <span className="flex gap-1 text-text-secondary"><span className="truncate">{b.sub}</span>
            {b.reached && <button data-variant="secondary" type="button" data-formula-edit={b.id} data-edit-step={b.step} aria-label={`Edit ${b.label}`} onClick={() => onEdit?.({ step: b.step, ...(b.focus ? { focus: b.focus } : {}) })} className="ms-auto shrink-0 text-primary underline">Edit</button>}</span>
        </div>
      ))}
    </div>
  );
}
