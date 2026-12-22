import { ATTRIBUTION } from './valueDrivers.js';
import { DEFAULT_CURRENCY, LOCALES } from './moneyDefaults.js';
import { valueChips } from './valueLedger.js';
import { wholeText } from './targetKpi.js';
import { threeDigits } from './valueLabels.js';
import { readTuneFromData } from './tuneFromData.js';

// REQ-436: state, slider ranges and request helpers of the Calculate value wizard. No value formula lives here (D1): every amount is the
// server's reply to POST /api/inspire/value/preview; this file only shapes what is sent and what is shown.
export const CASE_PLAN_ROUTE = '/api/inspire/value/case-plan';
export const PREVIEW_ROUTE = '/api/inspire/value/preview';
export const PREVIEW_DEBOUNCE_MS = 150;
export const FALLBACK_NOTICE = 'go/inspire could not read the data for this; the numbers are estimates you can change';
// REQ-448: with no AI model the plan starts with every value driver off, so nothing is invented; the reason comes from the server.
// RC7-B-03: a table with no date column is read as one year of data, said plainly, so the value is shown as an estimate.
export const PERIOD_ASSUMED_NOTICE = 'This table has no date column, so go/inspire assumed its records cover one year. Treat the value as an estimate.';
export const noModelNotice = (reason) => `No AI model planned this value${reason ? ` (${reason})` : ''}, so every value driver starts off. Turn on the ones that apply and set their numbers.`;

// Round up to 1, 2, 5 or 10 times a power of ten.
const nice = (x) => {
  const e = 10 ** Math.floor(Math.log10(x));
  const m = x / e;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * e;
};
// The slider of one estimate ask: range from its kind and default; a typed value above the max grows the max.
export function sliderRange(kind, def, typed = 0) {
  const v = Number(def) > 0 ? Number(def) : 1;
  let range;
  if (kind === 'pct') range = { min: 0, max: ATTRIBUTION.max, step: 1 };
  else if (kind === 'hours') range = { min: 0, max: Math.max(8, nice(v * 3)), step: 0.25 };
  else if (kind === 'count') range = { min: 0, max: Math.max(10, nice(v * 3)), step: 1 };
  else { const max = nice(v * 3); range = { min: 0, max, step: max >= 1000 ? max / 200 : 1 }; }
  // A typed value above the max moves the max to the next round number with headroom, never to the typed value itself.
  const t = Number(typed);
  return Number.isFinite(t) && t > range.max && kind !== 'pct' ? { ...range, max: nice(t * 2) } : range;
}

// REQ-451: the unit of one ask, from the plan's own `unit` when it names one, else from its kind and id.
export function unitOf(ask, currency) {
  if (typeof ask?.unit === 'string' && ask.unit) return ask.unit;
  const id = String(ask?.id || '');
  if (ask?.kind === 'pct') return '%';
  if (ask?.kind === 'hours') return 'hours';
  if (ask?.kind === 'money') return `${currency || DEFAULT_CURRENCY}${/hour/.test(id) ? ' per hour' : /year/.test(id) ? ' per year' : ''}`;
  return /people|headcount|analyst/.test(id) ? 'people' : /year/.test(id) ? 'per year' : 'records';
}

export const estimateAsks = (driver) => (driver?.asks || []).filter((a) => a.source === 'estimate');
export const isBad = (ask, value) => !Number.isFinite(Number(value)) || value === '' || Number(value) < 0 || (ask.kind === 'pct' && Number(value) > 100);

// REQ-474: the economic trend starts unticked with the AI's likely option; a saved choice wins when its option still exists.
const trendOf = (trend, old) => {
  const ids = (trend.options || []).map((o) => o.id);
  return { on: Boolean(old?.on), option: ids.includes(old?.option) ? old.option : trend.likely };
};

// FX-97: the market and customer factors of a plan (the old single economic_trend of a stored plan reads as one factor bounded by its options).
export function factorsOf(plan) {
  if (Array.isArray(plan?.economic_factors) && plan.economic_factors.length) return plan.economic_factors;
  const options = plan?.economic_trend?.options || [];
  if (!options.length) return [];
  const pcts = options.map((o) => Number(o.pct));
  const likely = options.find((o) => o.id === plan.economic_trend.likely) || options[0];
  return [{ id: 'economic_trend', label: 'Economic trend', why: likely.why || '', likely_pct: Number(likely.pct), min_pct: Math.min(...pcts), max_pct: Math.max(...pcts) }];
}
// Factors apply to the revenue part only, so the step exists only while a revenue kind is on.
export const isRevenueDriver = (d) => d?.id === 'revenue_uplift' || d?.verb === 'GROW REVENUE';
export const showsFactors = (plan, answers) => factorsOf(plan).length > 0 && driversOn(plan, answers).some(isRevenueDriver);
const clampPct = (f, v) => Math.max(Number(f.min_pct), Math.min(Number(f.max_pct), Number(v)));
// Each factor starts unticked at the AI's likely pct; a saved choice wins (kept inside the bounds); a trend ticked in an older save carries over.
function factorAnswers(plan, keep) {
  return Object.fromEntries(factorsOf(plan).map((f) => {
    const old = keep?.economic_factors?.[f.id];
    const legacy = f.id === 'economic_trend' && !old && keep?.economic_trend?.on
      ? (plan.economic_trend.options || []).find((o) => o.id === keep.economic_trend.option) : null;
    const pct = Number.isFinite(Number(old?.pct)) && old?.pct !== null && old?.pct !== '' ? clampPct(f, old.pct) : legacy ? clampPct(f, legacy.pct) : clampPct(f, f.likely_pct);
    return [f.id, { on: Boolean(old?.on) || Boolean(legacy), pct }];
  }));
}

// REQ-507 L7: the share caused by this use case starts at 60 (the confidence is its own answer, apart from it).
export const SHARE_DEFAULT = 60;

// REQ-782: saved "Your adjustments" rows, defaulted field by field so an old or hand-edited row never blocks the preview.
export function adjustmentsFor(plan, rows) {
  if (!Array.isArray(rows)) return [];
  return rows.filter((r) => r && typeof r === 'object').slice(0, 20).map((r, i) => ({
    id: typeof r.id === 'string' && r.id ? r.id : `adj_${i + 1}`,
    name: String(r.name ?? '').slice(0, 80),
    how: r.how === 'amt' ? 'amt' : 'pct',
    dir: r.dir === 'down' ? 'down' : 'up',
    value: Number.isFinite(r.value) && r.value >= 0 ? r.value : 0,
    to: typeof r.to === 'string' && r.to ? r.to : 'total', // kept as saved: the server's errors.adjustments names a row whose `to` left the plan
    why: String(r.why ?? '').slice(0, 200),
  }));
}
const adjustmentsKey = (plan, from) => (Array.isArray(from?.adjustments) && from.adjustments.length ? { adjustments: adjustmentsFor(plan, from.adjustments) } : {});

// The answers a plan starts with (or a saved shape 2 answers restore): every driver's on flag and estimate defaults.
export function initialAnswers(plan, saved = null) {
  const keep = saved?.shape === 2 ? saved : null;
  return {
    shape: 2,
    currency: keep?.currency || DEFAULT_CURRENCY,
    attribution_pct: keep?.attribution_pct ?? SHARE_DEFAULT,
    grouping: plan.grouping,
    // REQ-473: value is over all records; a group left out by an older save has no box to tick it back, so none is left out.
    excluded_groups: [],
    drivers: Object.fromEntries((plan.drivers || []).map((d) => {
      const old = keep?.drivers?.[d.id];
      return [d.id, { on: old ? Boolean(old.on) : Boolean(d.on),
        inputs: Object.fromEntries(estimateAsks(d).map((a) => [a.id, Number.isFinite(Number(old?.inputs?.[a.id])) && old?.inputs?.[a.id] !== undefined ? Number(old.inputs[a.id]) : a.default])) }];
    })),
    ...(plan.economic_trend ? { economic_trend: trendOf(plan.economic_trend, keep?.economic_trend) } : {}),
    ...(factorsOf(plan).length ? { economic_factors: factorAnswers(plan, keep) } : {}),
    // REQ-507 L7: the data scope, the ramp and cost, the story and the confidence (Low/Medium/High) a reopened value keeps.
    ...(keep?.scope ? { scope: keep.scope } : {}),
    economics: keep?.economics ? keep.economics : { ramp_pct: [40, 80, 100] },
    ...(keep?.story ? { story: keep.story } : {}),
    ...(keep?.confidence ? { confidence: keep.confidence } : {}),
    ...adjustmentsKey(plan, keep),
    calculated: false,
  };
}
// A new plan (another grouping) keeps the numbers the person already set.
export const carryAnswers = (plan, previous) => {
  const fresh = initialAnswers(plan);
  const drivers = Object.fromEntries(Object.entries(fresh.drivers).map(([id, d]) => [id, previous.drivers[id] ? { on: previous.drivers[id].on, inputs: { ...d.inputs, ...previous.drivers[id].inputs } } : d]));
  // The story approval is cleared because the numbers moved; its text and owners stay.
  const story = previous.story ? { ...previous.story, approved: false } : undefined;
  return { ...fresh, currency: previous.currency, attribution_pct: previous.attribution_pct, drivers,
    ...(previous.scope ? { scope: previous.scope } : {}), ...(previous.economics ? { economics: previous.economics } : {}),
    ...(previous.confidence ? { confidence: previous.confidence } : {}), ...(story ? { story } : {}), ...(previous.economic_trend && fresh.economic_trend ? { economic_trend: trendOf(plan.economic_trend, previous.economic_trend) } : {}),
    ...(fresh.economic_factors ? { economic_factors: factorAnswers(plan, previous) } : {}), ...adjustmentsKey(plan, previous) };
};

// The plan as sent: each driver's on flag follows the answers, so the server and the page agree on what is counted.
export const bodyOf = (plan, answers, calculated = false) => ({
  plan: { ...plan, drivers: plan.drivers.map((d) => ({ ...d, on: Boolean(answers.drivers[d.id]?.on) })) },
  // C24 (P247): "tune values from the data" is on unless it is off, so only the off choice is sent (an absent flag means on).
  answers: { ...answers, calculated, ...((answers.tune_from_data ?? readTuneFromData()) === false ? { tune_from_data: false } : {}) },
});
// The answers have a stable key, so the same numbers never send a second preview.
// The story and the confidence move no amount, so they are not part of the key (typing an owner must not ask the server again).
export const answersKey = (answers) => JSON.stringify({ ...answers, story: undefined, confidence: undefined, calculated: false });

export const driversOn = (plan, answers) => plan.drivers.filter((d) => answers.drivers[d.id]?.on);
// One label for a kind on every step (Story, Terms).
export const kindLabel = (d) => d.label;
export const partOf = (yearly, id) => (yearly?.parts || []).find((p) => p.id === id) || null;
// A document in another language writes money in that language's notation (Intl, compact), keeping the run currency.
const localeOf = (language) => LOCALES[language] || (Object.values(LOCALES).includes(language) ? language : ''); // a language name or its ISO code
const localMoney = (language, unit, amount) => { const locale = localeOf(language); const n = threeDigits(Number(amount)); if (!locale || locale === 'en' || !/^[A-Za-z]{3}$/.test(unit || '') || (n !== 0 && Math.abs(n) < 1) || Math.abs(n) >= 1e15) return ''; try { const f = (currencyDisplay) => new Intl.NumberFormat(locale, { style: 'currency', currency: unit.toUpperCase(), currencyDisplay, notation: 'compact', maximumFractionDigits: 1 }).format(n); const t = f('symbol'); return /^[$\u20ac\u00a3]\s?[\d.,]+$/.test(t) ? f('name') : t; } catch { return ''; } };
// A document is drawn synchronously with its language in force (as withLabels does for its labels), so every money text in it reads one rule.
let DOC_LANGUAGE = '';
export const withDocLanguage = (language, fn) => { const prev = DOC_LANGUAGE; DOC_LANGUAGE = language || ''; try { return fn(); } finally { DOC_LANGUAGE = prev; } };
// BUG-15: the translate route keeps numbers as they are, so translated prose still holds "$200K"; rewrite those tokens in the document language.
// ISO 4217 codes only: "ISO 9001" is not money.
const ISO_CODES = new Set(typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('currency') : ['USD', 'EUR', 'GBP', 'SAR', 'AED', 'JPY', 'CHF', 'CAD', 'AUD', 'CNY', 'INR', 'QAR', 'KWD', 'BHD', 'OMR', 'EGP']);
export const localizeMoneyIn = (text, language) => (typeof text === 'string' && localeOf(language) && localeOf(language) !== 'en' ? text.replace(/(?:([$€£])|\b([A-Z]{3}))\s?(\d[\d,]*(?:\.\d+)?)(?:\s?(K|M|B|thousand|million|billion)\b)?/g, (m, c, iso, n, k) => { const unit = c ? { '$': 'USD', '€': 'EUR', '£': 'GBP' }[c] : iso; return (c || ISO_CODES.has(unit) ? moneyText(unit, Number(n.replace(/,/g, '')) * ({ K: 1e3, M: 1e6, B: 1e9, thousand: 1e3, million: 1e6, billion: 1e9 }[k] || 1), language) : '') || m; }) : text);
export const docLocalMoney = (unit, amount) => localMoney(DOC_LANGUAGE, unit, amount);
export const moneyText = (unit, amount, language = DOC_LANGUAGE, exact) => (Number.isFinite(Number(amount)) ? localMoney(language, unit || DEFAULT_CURRENCY, amount) || valueChips([{ kind: 'money', unit: unit || DEFAULT_CURRENCY, amount: exact ? Number(amount) : threeDigits(Number(amount)) }], 1).shown[0]?.text || '' : '');
// C52-I41 (BUG-15 leak, REQ-503, D-C51-19): a value story or formula is written in English notation ("$200K") when the ledger builds it; a translated document reads it in its language's notation.
export const localMoneyIn = (text, unit, language) => (!localeOf(language) || localeOf(language) === 'en' ? text : String(text ?? '').replace(/(?:[$\u20ac\u00a3\u00a5\u20b9]|\b[A-Z]{3} )(\d[\d,]*(?:\.\d+)?)([KMB])?\b/g, (m, n, k) => moneyText(unit, Number(n.replace(/,/g, '')) * ({ K: 1e3, M: 1e6, B: 1e9 }[k] || 1), language) || m));
// C38-C02r2r1-03: the model echoes the plan range as raw digits ("100000-100000000"); a person reads it as money ("$100K to $100M").
export const rangesAsMoney = (text, currency) => String(text ?? '').replace(/\b(\d{4,})\s*[-\u2013]\s*(\d{4,})\b/g, (_m, lo, hi) => `${moneyText(currency, lo)} to ${moneyText(currency, hi)}`);
// C47-CUJ-B-GAPS-G13 (REQ-652): the model may leave a driver's "why" empty; the page still opens with one plain sentence built from the label and its inputs.
export const explainerOf = (driver, currency) => rangesAsMoney(driver.why, currency).trim()
  || `${driver.label} is worked out from ${(driver.asks || []).slice(0, 3).map((a) => String(a.label || '').replace(/[?.]+$/, '').toLowerCase()).filter(Boolean).join(', ') || 'a few figures about this use case'}; change any figure below until it reads right.`;
export const totalText = (yearly) => (yearly?.total ? moneyText(yearly.total.unit, yearly.total.amount) : '');
// A count of records, rows or groups is whole.
export const countText = wholeText;
export const amountText = (n) => (Number.isFinite(Number(n)) ? wholeText(n) : '0');
// Rounded for show; a data figure is the server's value for the groups that are in.
export const figureText = (kind, value, currency) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  return kind === 'money' ? moneyText(currency, n) : kind === 'pct' ? `${wholeText(n)}%` : wholeText(n);
};
export const recordsOf = (plan, answers) => (plan.groups || []).filter((g) => !answers.excluded_groups.includes(g.g)).reduce((s, g) => s + Number(g.records_per_year || 0), 0);

// RC7-B-03: a 4xx answer is the same on every try (the server said no to this request), so the dialog offers no Retry for it.
export const isDeterministicFailure = (err) => Number(err?.status) >= 400 && Number(err?.status) < 500;

// REQ-472 (FX-62): the one line that says whether a model reviewed the plan's value. No review (an older server) says nothing.
// RC2-W4-09: the reason is model prose with its own figures. When the reviewed figure is not the value shown (shown = { unit, amount }), the line names both from the records and drops the prose.
// T-VAL-05-a: a save stamps review.accepted_amount with the total it saved; that is the figure the review covers, else the model's amount.
export const reviewCovers = (review, shown) => {
  const reviewed = review?.accepted_amount ?? review?.amount;
  const [a, b] = [Number(reviewed), Number(shown?.amount)];
  return !(reviewed != null && shown?.amount != null && Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) > 0.01 * Math.max(Math.abs(a), Math.abs(b)));
};
// RC2-W4-09: the yearly a box shows; a review of another amount leaves it an unreviewed estimate. The card and the row both use this.
export const shownYearly = (yearly, review) => (yearly && !reviewCovers(review, yearly.total) ? { ...yearly, calculated: false } : yearly);
export const reviewLineOf = (review, shown) => {
  if (!review || typeof review !== 'object') return '';
  if (!reviewCovers(review, shown)) return `${review.approved ? 'Databricks AI reviewed' : 'A model review did not approve'} ${moneyText(shown.unit, Number(review.amount))} a year; the saved value of ${moneyText(shown.unit, Number(shown.amount))} has not been reviewed.`;
  return review.approved ? `Reviewed by Databricks AI: ${review.reason}` : `Not approved by a model review: ${String(review.reason).replace(/[.\s]+$/, '')}. Saved as an estimate.`;
};
// REQ-474: the AI's likely value of the use case, one line.
export const likelyLineOf = (likely, share = 100) => {
  if (!likely || !Number.isFinite(Number(likely.amount))) return '';
  return `Likely value (AI): ${moneyText(likely.currency, likely.amount)}${Number(share) > 0 && Number(share) < 100 ? `; this use case earns ${amountText(share)}% of it` : ''}`;
};

// REQ-442: why the Calculate now button on a wizard step says what it says (the same words are its tooltip), and when it is off.
export function calcNowWhy({ busy = false, calcWaiting = false, ready = false, facts = null, page = '', scopeDone = false, anyOn = false } = {}) {
  if (busy) return 'Saving your numbers';
  if (calcWaiting) return 'Working out the numbers for this use case';
  if (!ready) return !facts ? 'go/inspire is reading your data' : page === 'data' && !scopeDone ? 'Check your filter first' : 'Work out the value with the numbers so far';
  return !anyOn ? 'Tick a kind of value first' : 'Save these numbers as a provisional estimate';
}

// REQ-437: one kind of value ticked in or out of the estimate (the Kinds step and the Save step both call this).
export const toggleKind = (answers, id) => ({ ...answers, drivers: { ...answers.drivers, [id]: { ...answers.drivers[id], on: !answers.drivers[id]?.on } } });

// REQ-435: what is still wrong with a number a person types into the value box; '' when it can be saved. The server refuses a number below zero, so the form does first.
export function manualProblem({ amount = '', by = '', reason = '' } = {}) {
  const text = String(amount).trim();
  const n = Number(text);
  if (text !== '' && Number.isFinite(n) && n < 0) return 'The number cannot be below zero.';
  const missing = [!(text !== '' && Number.isFinite(n)) && 'the number', !String(by).trim() && 'by whom', !String(reason).trim() && 'the reason'].filter(Boolean);
  return missing.length ? `Fill in ${missing.join(', ')}.` : '';
}
