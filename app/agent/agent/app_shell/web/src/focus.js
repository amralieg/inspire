// REQ-542: the pure rules of the One-by-One wizard. The App renders page.focus_spec; nothing here calls a model.
import { NOT_RECORDED, formatValue } from './format.js';
import { DEFAULT_ACTIONS } from './focusSpec.js';
import { resolveWorkMode } from './onboarding.js';
import { DISMISSED, DONE, statusKind } from './records.js';

const CLAUSE = /^\s*([A-Za-z_][\w]*)\s*(=|!=|>=|<=|>|<)\s*('([^']*)'|"([^"]*)"|-?\d+(?:\.\d+)?)\s*$/;
const num = (v) => (v === null || v === '' || typeof v === 'boolean' ? NaN : Number(v));

// queue.filter is "column op value" clauses joined by AND. The column "status" reads the record's action status when the row has no such column.
function clauseTest(text) {
  const m = CLAUSE.exec(text);
  if (!m) return () => true;
  const [, column, op, raw, single, double] = m;
  const quoted = single ?? double;
  const want = quoted ?? Number(raw);
  return (row) => {
    const have = column === 'status' && !Object.prototype.hasOwnProperty.call(row, 'status') ? statusKind(row._inspire_status) : row[column];
    if (have == null) return false;
    const both = typeof want === 'number' && Number.isFinite(num(have));
    const a = both ? num(have) : String(have);
    const b = both ? want : String(want);
    return { '=': a === b, '!=': a !== b, '>': a > b, '<': a < b, '>=': a >= b, '<=': a <= b }[op];
  };
}

export function queueOf(rows, queue) {
  const tests = String(queue?.filter || '').split(/\s+AND\s+/i).filter((t) => t.trim()).map(clauseTest);
  const kept = (Array.isArray(rows) ? rows : []).filter((r) => r && tests.every((t) => t(r)));
  const column = queue?.order?.column;
  if (!column) return kept;
  const sign = queue.order.direction === 'asc' ? 1 : -1;
  const value = (r) => r[column];
  return kept.map((r, i) => ({ r, i })).sort((x, y) => {
    const a = value(x.r);
    const b = value(y.r);
    if (a == null || b == null) return a == null && b == null ? x.i - y.i : a == null ? 1 : -1;
    const an = num(a);
    const bn = num(b);
    const c = Number.isFinite(an) && Number.isFinite(bn) ? an - bn : String(a).localeCompare(String(b));
    return c * sign || x.i - y.i;
  }).map((x) => x.r);
}

// 2 to 5 steps and the last one decides; anything else is not a wizard, so the page keeps its list. (The card shows the decision on every step.)
export function stepsOf(spec) {
  const steps = spec?.steps;
  if (!Array.isArray(steps) || steps.length < 2 || steps.length > 5) return [];
  return steps.at(-1)?.kind === 'decide' ? steps : [];
}

export const stepLabel = (steps, index) => (Array.isArray(steps) && steps.length ? `Step ${Math.min(Math.max(index, 0), steps.length - 1) + 1} of ${steps.length}` : '');

export function decideChoices(spec, allowed) {
  const list = spec?.decide?.choices ?? spec?.choices;
  const ok = new Set(allowed == null ? DEFAULT_ACTIONS : allowed);
  return Array.isArray(list) ? list.filter((c) => ok.has(c?.action)) : [];
}

// C72-GENAPP-NODECISION: a card always offers a decision. When the spec lists none the App can act on, the record action set stands in, so the
// owner is never left with only Back, Next and Skip.
// One list of the record actions and their button words: the card's stand-in decisions and the Genie offer rows both read it.
export const ACTION_LABELS = [['done', 'Mark done'], ['not_an_issue', 'Not an issue'], ['snooze', 'Snooze'], ['assign', 'Assign']];
const ACTION_DETAIL = { done: 'Close this record as handled.', not_an_issue: 'Dismiss it with a reason.', snooze: 'Bring it back on a date.', assign: 'Hand it to someone.' };
export const FALLBACK_CHOICES = ACTION_LABELS.map(([action, label]) => ({ label, detail: ACTION_DETAIL[action], action }));
export function choicesOf(spec, allowed) {
  const own = decideChoices(spec, allowed);
  if (own.length) return own;
  const ok = new Set(allowed == null ? DEFAULT_ACTIONS : allowed);
  return FALLBACK_CHOICES.filter((c) => ok.has(c.action));
}

const PLACEHOLDER = /^(n\/?a|na|nan|null|none|undefined|-+)$/i;
// A whole number under 10000 is a count, a year or an id: written as is, never "2K". A small fraction keeps two significant digits (0.0004 is not 0).
const plainNumber = (n) => {
  const a = Math.abs(n);
  if (Number.isInteger(n) && a < 10000) return String(n);
  return a >= 1000 ? formatValue(n, 'number') : n.toLocaleString('en-US', a < 1 ? { maximumSignificantDigits: 2 } : { maximumFractionDigits: a < 100 ? 1 : 0 });
};
// C72-GENAPP-NODECISION: the sentence under a step names the record's number for people: rounded, and a missing value is the App's one missing-data word,
// never a raw float, an empty gap or a 0 placeholder.
export function fillAnswer(template, row, bind, name, reference) {
  const raw = row?.[bind?.value];
  const text = typeof raw === 'string' ? raw.trim() : raw;
  const n = typeof text === 'number' || (typeof text === 'string' && text !== '') ? Number(text) : NaN;
  const missing = text == null || text === '' || (typeof text === 'string' && PLACEHOLDER.test(text)) || (typeof text === 'number' && !Number.isFinite(text));
  const shown = missing ? NOT_RECORDED : Number.isFinite(n) ? plainNumber(n) : formatValue(text, 'text');
  const words = { record: name, value: shown, reference: reference || 'the rest of the list' };
  return String(template || '').replace(/\{(\w+)\}/g, (_, k) => words[k] ?? '');
}

// log: [{ key, action }] where action 'skip' is a skipped item.
export function summaryOf(log) {
  const out = { skipped: 0, total: 0 };
  for (const entry of log || []) {
    const name = entry.action === 'skip' ? 'skipped' : entry.action;
    out[name] = (out[name] || 0) + 1;
    out.total += 1;
  }
  return out;
}

export const modeOf = (prefs, count) => resolveWorkMode(prefs || {}, count);

// What records/act is sent for a decide choice. The note is the owner, the reason or the date, per action (shell_actions.record_values).
export const NOTE_FIELDS = { assign: ['Assign to', 'text', 'action_owner'], not_an_issue: ['Reason', 'text', 'dismiss_reason'], snooze: ['Snooze until', 'date', 'snooze_until'] };
export function actionValues(action, note = '') {
  if (action === 'done') return note ? { action_status: DONE, action_note: note } : { action_status: DONE };
  if (action === 'not_an_issue') return { action_status: DISMISSED, dismiss_reason: note };
  const field = NOTE_FIELDS[action]?.[2];
  return field ? { [field]: note } : {};
}

// The drawer sits on top of the page (a modal dialog), so its own toggle asks the page to go back to One by one with this event.
export const FOCUS_MODE = 'inspire:focus-mode';
