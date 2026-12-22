import { factorsOf, moneyText, partOf, countText } from './valueWizard.js';
import { totalFormulaOf } from './valueModel.js';
import { adjustmentLine } from './valueStory.js';

const partId = (f) => (f.id === 'economic_trend' ? f.id : `factor_${f.id}`);
const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : null);
const STEP_KEYS = ['data', 'kinds'];

export const defaultSteps = (plan, answers) => [...STEP_KEYS, ...(plan?.drivers || []).filter((d) => answers?.drivers?.[d.id]?.on).map((d) => `kind:${d.id}`), 'market', 'adjustments', 'economics', 'story', 'terms'];

export function formulaBoxesOf({ plan, answers, yearly, status, steps, current }) {
  const order = steps || defaultSteps(plan, answers);
  const at = order.indexOf(current);
  const y = status === 'error' ? null : yearly;
  const cur = y?.currency || answers?.currency;
  const money = (n) => (num(n) === null ? 'Not set' : moneyText(cur, n));
  const box = (id, label, text, sub, source, step, focus) => {
    const i = order.indexOf(step);
    const reached = i >= 0 && i <= at;
    return { id, label, text: reached ? text : '?', sub: reached ? sub : `step ${new Set((i < 0 ? order : order.slice(0, i + 1)).map((k) => (k === 'kinds' || k.startsWith('kind:') ? 'kind' : k))).size + (i < 0 ? 1 : 0)}`, source, step, ...(focus ? { focus } : {}), reached };
  };
  const vol = totalFormulaOf({ plan, answers, yearly: y }).terms[0];
  const boxes = [box('volume', 'Records counted', vol.value === null ? 'Not set' : countText(vol.value), vol.unit, vol.source, 'data')];
  for (const d of (plan?.drivers || []).filter((x) => answers?.drivers?.[x.id]?.on)) {
    const part = partOf(y, d.id);
    boxes.push(box(d.id, d.label, money(part?.amount), part?.base_amount !== undefined && part?.base_amount !== null ? 'adjusted by you' : d.verb || '', answers.drivers[d.id].source || 'input', `kind:${d.id}`, d.id));
  }
  const on = factorsOf(plan).filter((f) => answers?.economic_factors?.[f.id]?.on);
  if (on.length) {
    const sum = on.reduce((s, f) => s + (num(partOf(y, partId(f))?.amount) || 0), 0);
    boxes.push(box('market', 'Market factors', y ? money(sum) : 'Not set', on.map((f) => `${f.label} ${money(partOf(y, partId(f))?.amount)}`).join(', '), 'assumption', 'market'));
  }
  const adj = y?.adjustments;
  const rows = Array.isArray(adj) ? adj : [];
  boxes.push(box('adjustments', 'Your own items', !y ? 'Not set' : rows.length ? rows.map((r) => adjustmentLine(r, cur)).join(' ') : 'none', rows.length ? `${rows.length} added by you` : 'optional', 'user', 'adjustments'));
  const before = num(y?.before_adjustments);
  boxes.push(box('value', 'Value a year', money(y?.total?.amount), before === null ? 'full effect' : `before your adjustments ${moneyText(cur, before)}`, 'calculated', 'adjustments'));
  const years = y?.projection?.years || [];
  const p = y?.projection;
  const sub = ['once it is fully up and running', num(p?.payback_months) !== null && `payback ${p.payback_months} months`].filter(Boolean).join(', ');
  boxes.push(box('three_years', 'Value in 3 years', years.length ? money(years.reduce((s, r) => s + (num(r.likely) || 0), 0)) : 'Not set', sub, 'calculated', 'economics'));
  return boxes;
}
