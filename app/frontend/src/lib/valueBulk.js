import { tableOfUseCase } from './calculatedValue.js';
import { nameOfUseCase, trackingIdOf } from './useCaseFields.js';
import { CASE_PLAN_ROUTE, PREVIEW_ROUTE, bodyOf, initialAnswers, isDeterministicFailure, moneyText, reviewCovers } from './valueWizard.js';

// REQ-441: value for many use cases at once, from the defaults. A pure runner (no React, no network): the worker does one use case.
export const VALUE_BULK_WORKERS = 4;
// RC11D-C2-02: one rule with the value totals (backend valueTotals.useCaseOf): a shape 2 save whose plan review covers its amount.
export const isCalculated = (saved) => Boolean(saved && saved.answers?.shape === 2 && reviewCovers(saved.answers.plan?.review, saved.yearly?.total) && (saved.yearly?.calculated ?? saved.answers.calculated));

// REQ-594h: the use cases to queue on their own: every one with no saved value, with or without a table (the defaults need no table).
export const valueItemOf = (uc) => ({ id: trackingIdOf(uc), name: nameOfUseCase(uc), table: tableOfUseCase(uc) });
// REQ-472: every auto-calculated value carries the LLM review. A use case joins the queue with no saved value, or with an auto value that is stale (its data changed) or never
// got a model review (the reviewer failed or was skipped). Only a row marked origin 'auto' (the queue) or 'discover' (a Discover run) can join: a value a person typed or saved (answers.manual,
// origin 'person') is their input, and a row with no origin (saved before REQ-472) is not known to be auto, so neither is ever re-queued (REQ-449: no PUT on a dialog open or close).
const AUTO_ORIGINS = ['auto', 'discover'];
export const needsAutoValue = (saved) => {
  if (!saved?.yearly) return true;
  const a = saved.answers;
  if (!a || a.manual || saved.yearly.manual || !AUTO_ORIGINS.includes(a.origin)) return false; // no answers record or no auto mark: not known to be auto
  return Boolean(saved.yearly.stale) || !a.plan?.review?.model;
};
export const autoValueItems = (ucs, saved) => ucs.flatMap((uc) => (trackingIdOf(uc) && needsAutoValue(saved[trackingIdOf(uc)]) ? [valueItemOf(uc)] : []));

// REQ-784: the ticked use cases split by value: have (a calculated one), none, and how many of the have a person edited (a typed value).
export const splitByValue = (ucs, saved) => {
  const have = ucs.filter((uc) => isCalculated(saved[trackingIdOf(uc)]));
  return { have, none: ucs.filter((uc) => !have.includes(uc)), edited: have.filter((uc) => saved[trackingIdOf(uc)].answers?.manual || saved[trackingIdOf(uc)].yearly?.manual).length };
};

export const valueTotalSettling = ({ isProgressive = false, bulkRun = null, sessionId = '' } = {}) =>
  Boolean(isProgressive || (bulkRun && bulkRun.running && String(bulkRun.sessionId) === String(sessionId ?? '')));

// RC11D-A2e-01: the reason of each use case the run could not value, by id (the row shows it beside Calculate value).
export const failedReasons = (rows) => Object.fromEntries(rows.filter((r) => r.state === 'failed' || r.state === 'skipped').map((r) => [r.id, r.message || r.reason]));

// FX-51 (REQ-448): one use case is usually worth 100K-100M a year. A value outside it, or 0, is never shown or saved as calculated.
export const VALUE_LOW = 100000;
export const VALUE_HIGH = 100000000;
export const outsideValueRange = (amount) => Number.isFinite(Number(amount)) && (Number(amount) < VALUE_LOW || Number(amount) > VALUE_HIGH);
// RC7-B-15: the note claims "outside" only for a value that is outside; a value inside the range that the AI review did not approve says that.
export const rangeNote = (unit, amount) => (outsideValueRange(amount) || !Number.isFinite(Number(amount))
  ? `Check this value: ${moneyText(unit, amount) || amount} is outside the usual 100K-100M range`
  : `Check this value: ${moneyText(unit, amount)} a year was not approved by the AI review`);

// c40 valrange: the check a card shows. The server's when it flagged the value; else the plain rangeNote when the shown amount is outside 100K-100M (saves of older builds carry no check).
export const shownCheck = (check, unit, amount) => (check?.outside ? check : outsideValueRange(amount) ? { outside: true, plain: true, reason: rangeNote(unit, amount) } : null);

// REQ-769: the bar's "n of N calculated" and the box's growing total (per currency, formatted like the value box) from the run's rows.
export function runProgress(rows) {
  const counted = rows.filter((r) => r.state !== 'skipped' && !r.extra);
  const sums = {};
  for (const r of counted) if (r.state === 'done' && Number.isFinite(Number(r.yearly?.total?.amount))) sums[r.yearly.total.unit || 'USD'] = (sums[r.yearly.total.unit || 'USD'] || 0) + Number(r.yearly.total.amount);
  const done = counted.filter((r) => r.state === 'done').length;
  const failed = counted.filter((r) => r.state === 'failed').length;
  return { done, failed, total: counted.length, label: `${done} of ${counted.length} calculated`, totals: Object.entries(sums).map(([unit, amount]) => ({ unit, amount, text: moneyText(unit, amount) })) };
}

export const SOURCE_GONE_NOTICE = "The tables this run read are no longer there, so go/inspire can't plan values for its use cases.";
const messageOf = (err) => String(err?.message || err || 'The value could not be calculated.');

// items: [{ id, skip? }]. Item states: waiting, working, done (yearly), failed (message), skipped (reason; also a 422 from the worker), stopped.
// At most `concurrency` workers are in flight; the next item starts when one ends; a failure never stops the others.
// Abort (signal) starts nothing new and marks every waiting item 'stopped'; the ones in flight finish. Resolves with the final rows.
// onUpdate(rows) gets a fresh array of { id, state, ... } after every change.
export function runBulk({ items, worker, concurrency = VALUE_BULK_WORKERS, onUpdate = () => {}, signal = null, afterRun = null, pool = { inFlight: 0, pumps: new Set() } }) {
  const rows = items.map((it) => (it.skip ? { id: it.id, state: 'skipped', reason: it.skip } : { id: it.id, state: 'waiting' }));
  const publish = () => onUpdate(rows.map((r) => ({ ...r })));
  const queue = items.map((it, i) => i).filter((i) => rows[i].state === 'waiting');
  publish();
  return new Promise((resolve) => {
    let inFlight = 0;
    const pump = () => {
      while (pool.inFlight < concurrency && queue.length && !signal?.aborted) {
        const i = queue.shift();
        inFlight += 1;
        pool.inFlight += 1;
        rows[i] = { id: items[i].id, state: 'working' };
        Promise.resolve().then(() => worker(items[i])).then(
          (got) => { rows[i] = { id: items[i].id, state: 'done', yearly: got?.yearly || got || null, ...(got?.check ? { check: got.check } : {}), ...(got?.review ? { review: got.review } : {}) }; },
          (err) => {
            // A 422 is deterministic (the use case cannot be estimated from defaults): skipped with the server's reason, no Retry.
            // c25_nodate: any other 4xx cannot be fixed by trying again either: the row is marked final, so it has no Retry.
            // The server says the run's source tables are gone (code source_missing): every other row would get the same answer, so the waiting rows stop and the panel shows one notice.
            if (err?.body?.code === 'source_missing') {
              rows[i] = { id: items[i].id, state: 'stopped', gone: true };
              queue.splice(0).forEach((j) => { rows[j] = { id: items[j].id, state: 'stopped', gone: true }; });
              return;
            }
            rows[i] = err?.status === 422 ? { id: items[i].id, state: 'skipped', reason: messageOf(err) } : { id: items[i].id, state: 'failed', message: messageOf(err), ...(isDeterministicFailure(err) ? { final: true } : {}) };
          },
        ).then(() => { inFlight -= 1; pool.inFlight -= 1; publish(); pool.pumps.forEach((p) => p()); });
      }
      if (signal?.aborted) queue.splice(0).forEach((i) => { rows[i] = { id: items[i].id, state: 'stopped' }; });
      if (!inFlight && !queue.length) {
        pool.pumps.delete(pump);
        publish();
        const final = rows.map((r) => ({ ...r }));
        // REQ-480: the run's values are in; the run review (one model call for the whole run) follows. It never fails the run.
        if (afterRun && final.some((r) => r.state === 'done')) Promise.resolve().then(() => afterRun(final)).catch(() => {}).then(() => resolve(final));
        else resolve(final);
        return;
      }
      publish();
    };
    pool.pumps.add(pump);
    signal?.addEventListener?.('abort', pump);
    pump();
  });
}

// REQ-480: the whole-run review the server makes once a run's values are saved. Fire-and-forget from runBulk's afterRun.
export const RUN_REVIEW_ROUTE = '/api/inspire/value/run-review';
export const runReviewAfter = ({ apiPostJson, inspireDatabase, warehouseId, sessionId }) => () => apiPostJson(RUN_REVIEW_ROUTE,
  { inspire_database: inspireDatabase, warehouse_id: warehouseId, session_id: String(sessionId) });

// REQ-AUD-01d: a Discover run saves rows (answers.origin 'discover') but cannot make the run review; it is due once, while such rows exist and no review row does.
export const discoverReviewDue = (byId) => !byId?.__run_review__ && Object.values(byId || {}).some((r) => r?.answers?.origin === 'discover');

// The worker for one use case: the case plan, its defaults, then the same save the wizard's Calculate makes (calculated true, FX-34 D13).
// save(id, table, answers) is the plain save (saveAnswers), so the worker needs no mounted page.
export const valueWorker = ({ apiPostJson, inspireDatabase, warehouseId, sessionId, save, currency: currencyOf }) => Object.assign(async (item) => {
  const currency = typeof currencyOf === 'function' ? currencyOf() : currencyOf; // C47-I41-BUG-21b: read per row, so a worker built before the run list landed still saves in the run currency
  // RC6-G-01: the server plans on a table; with none, no request is made and the row is skipped (status 422 reads as skipped).
  if (!item.table) throw Object.assign(new Error('This use case names no table to plan its value on.'), { status: 422 });
  const got = await apiPostJson(CASE_PLAN_ROUTE, { inspire_database: inspireDatabase, warehouse_id: warehouseId, session_id: String(sessionId),
    use_case_id: item.id, table: item.table, ...(currency ? { currency } : {}) });
  if (got?.skipped) throw Object.assign(new Error(got.reason || 'go/inspire found no records to plan a value on.'), { status: 422 }); // D-C50-09: the server's 200 refusal reads as the 422 skipped row, no Retry
  if (!got?.plan) throw new Error('go/inspire got no plan back for this use case.');
  const plan = got.plan;
  const answers = initialAnswers(plan, currency ? { shape: 2, currency } : null); // REQ-789: the run's currency, not USD
  // FX-51: the server says a plan's value is outside the range after one retry; it is saved as an estimate (calculated false) and the row says so.
  // REQ-594h: no model planned it: the default assumptions are saved, marked source 'defaults' and not calculated.
  const check = plan.value_check || null;
  // REQ-472: origin 'auto' marks a value no person typed: the queue re-reviews it when its review failed or its data changed (needsAutoValue).
  const body = bodyOf(plan, { ...answers, origin: 'auto' }, Boolean(plan.model) && !check);
  // RC7W-W3-10: the same save as the card's Calculate: the plan review is stamped with the total it was saved at, so a reload reads it as covered (calculated).
  const total = plan.review ? (await apiPostJson(PREVIEW_ROUTE, body))?.yearly?.total : null;
  const sent = { ...body.answers, ...(plan.model ? {} : { source: 'defaults' }), plan: { ...body.plan, ...(total ? { review: { ...plan.review, accepted_amount: total.amount } } : {}) } };
  const saved = await save(item.id, item.table, sent);
  // REQ-472 (c): the model review of the plan travels with the row, so the bulk panel shows the same line the dialog shows.
  return { ...saved, answers: saved.answers || sent, ...(check ? { check } : {}), ...(plan.review ? { review: plan.review } : {}) };
}, { afterRun: runReviewAfter({ apiPostJson, inspireDatabase, warehouseId, sessionId }) });
