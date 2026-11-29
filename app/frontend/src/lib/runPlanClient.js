// REQ-587 d6b: the client of the run-plan routes (app/backend/lib/runPlans.js). Every call takes the settings of the page
// ({ token, databricksHost, inspireDatabase, warehouseId }) as its last argument; launchPlan also takes the launch `params`.
import { makeApiFetch, makeApiPostJson } from './apiClient.js';

const BASE = '/api/inspire/runplans';
const where = (ctx = {}) => ({ inspire_database: ctx.inspireDatabase || '', warehouse_id: ctx.warehouseId || '' });
const auth = (ctx = {}) => ({ token: ctx.token, databricksHost: ctx.databricksHost });

const fetchRuns = (sessionId, ctx = {}) => makeApiFetch(auth(ctx))(`${BASE}?${new URLSearchParams({ ...where(ctx), ...(sessionId ? { session_id: String(sessionId) } : {}) })}`);

export async function listRuns(sessionId, ctx = {}) {
  return (await fetchRuns(sessionId, ctx))?.runs || [];
}

// REQ-592: the prompt-cache figure of one session ({ hit_pct, saved_usd }, null parts are unknown), or null when the run has no ledger rows.
export async function sessionCache(sessionId, ctx = {}) {
  return (await fetchRuns(sessionId, ctx))?.cache?.[String(sessionId)] || null;
}

// The "Prompt cache" line: "Prompt cache: 60% cached · $0.42 saved", "Prompt cache: unknown", or '' (no line) for a run with no rows.
export function promptCacheText(cache) {
  if (!cache) return '';
  if (cache.hit_pct == null) return 'Prompt cache: unknown';
  const saved = cache.saved_usd == null ? '$ saved unknown' : `$${Number(cache.saved_usd).toFixed(2)} saved`;
  return `Prompt cache: ${cache.hit_pct}% cached · ${saved}`;
}

export const launchPlan = (runs, ctx = {}) => makeApiPostJson(auth(ctx))(`${BASE}/launch`, { ...where(ctx), params: ctx.params || {}, runs });
export const startRun = (planId, ctx = {}) => makeApiPostJson(auth(ctx))(`${BASE}/start`, { ...where(ctx), plan_id: planId });
export const cancelRun = (planId, ctx = {}) => makeApiPostJson(auth(ctx))(`${BASE}/cancel`, { ...where(ctx), plan_id: planId });
