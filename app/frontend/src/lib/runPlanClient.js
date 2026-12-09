// REQ-587 d6b: the client of the run-plan routes (app/backend/lib/runPlans.js). Every call takes the settings of the page
// ({ token, databricksHost, inspireDatabase, warehouseId }) as its last argument; launchPlan also takes the launch `params`.
import { makeApiFetch, makeApiPostJson } from './apiClient.js';
import { underOne, wholeText } from './targetKpi.js';

const BASE = '/api/inspire/runplans';
const where = (ctx = {}) => ({ inspire_database: ctx.inspireDatabase || '', warehouse_id: ctx.warehouseId || '' });
const auth = (ctx = {}) => ({ token: ctx.token, databricksHost: ctx.databricksHost });

// RC7W-W2-08: advance=1 asks the backend to tick as the person first: a run the App's timer could not launch (it has no sign-in to check reads with) starts here.
const fetchRuns = (sessionId, ctx = {}) => makeApiFetch(auth(ctx))(`${BASE}?${new URLSearchParams({ ...where(ctx), advance: '1', ...(sessionId ? { session_id: String(sessionId) } : {}), ...(ctx.includeArchived ? { include: 'archived' } : {}) })}`);

export async function listRuns(sessionId, ctx = {}) {
  return (await fetchRuns(sessionId, ctx))?.runs || [];
}

// REQ-592: the prompt-cache figure of one session ({ hit_pct, saved_usd }, null parts are unknown), or null when the run has no ledger rows.
// RC5-DIS-06: jobRunId is the Databricks run of the session's one plan row, or null when it has none or several (Monitor then cannot tell which to act on).
// RC5-RUN-03: planId names the plan whose log file the run log opens: the plan of ctx.runId, else the session's one plan row.
export async function sessionRead(sessionId, ctx = {}) {
  const got = await fetchRuns(sessionId, ctx);
  const runs = got?.runs || [];
  const ids = runs.map((r) => r.job_run_id).filter((id) => id != null);
  const own = ctx.runId ? runs.find((r) => String(r.job_run_id) === String(ctx.runId)) : runs.length === 1 ? runs[0] : null;
  return { cache: got?.cache?.[String(sessionId)] || null, jobRunId: ids.length === 1 && runs.length === 1 ? String(ids[0]) : null, planId: own?.plan_id || '' };
}
export const sessionCache = async (sessionId, ctx = {}) => (await sessionRead(sessionId, ctx)).cache;

// The "Prompt cache" line: "Prompt cache: 60% cached · $0.42 saved", "Prompt cache: unknown", or '' (no line) for a run with no rows.
export function promptCacheText(cache) {
  if (!cache) return '';
  if (cache.hit_pct == null) return 'Prompt cache: unknown';
  const saved = cache.saved_usd == null ? '$ saved unknown' : `${underOne(cache.saved_usd) || `$${wholeText(cache.saved_usd)}`} saved`;
  return `Prompt cache: ${cache.hit_pct}% cached · ${saved}`;
}

export const launchPlan = (runs, ctx = {}) => makeApiPostJson(auth(ctx))(`${BASE}/launch`, { ...where(ctx), params: ctx.params || {}, runs });
export const startRun = (planId, ctx = {}) => makeApiPostJson(auth(ctx))(`${BASE}/start`, { ...where(ctx), plan_id: planId, session_id: ctx.sessionId || undefined });
export const deferRun = (planId, ctx = {}) => makeApiPostJson(auth(ctx))(`${BASE}/defer`, { ...where(ctx), plan_id: planId, session_id: ctx.sessionId || undefined });
export const cancelRun = (planId, ctx = {}) => makeApiPostJson(auth(ctx))(`${BASE}/cancel`, { ...where(ctx), plan_id: planId, session_id: ctx.sessionId || undefined });
export const moveRun = (planId, direction, ctx = {}) => makeApiPostJson(auth(ctx))(`${BASE}/move`, { ...where(ctx), plan_id: planId, session_id: ctx.sessionId || undefined, direction });

// RUN-2: archive, restore and delete one run; a refusal answers 409 {error} and the error carries that text. The assets call lists what a run built (delete never removes them).
const planCall = (verb) => (planId, ctx = {}) => makeApiPostJson(auth(ctx))(`${BASE}/${verb}`, { ...where(ctx), planId, plan_id: planId, session_id: ctx.sessionId || undefined }, { raise: false });
export const archiveRun = planCall('archive');
export const restoreRun = planCall('restore');
export const deleteRun = planCall('delete');
export const runAssets = async (planId, ctx = {}) => (await makeApiFetch(auth(ctx))(`${BASE}/assets?${new URLSearchParams({ ...where(ctx), planId })}`, { raise: false })) || {};
export const cancelPlan = cancelRun;
const planGet = (path) => (planId, ctx = {}) => makeApiFetch(auth(ctx))(`${BASE}/${path}?${new URLSearchParams({ ...where(ctx), planId })}`);
export const runSavedCost = planGet('saved_cost'); // { saved, manual_estimate, actual_cost, formula, inputs }
