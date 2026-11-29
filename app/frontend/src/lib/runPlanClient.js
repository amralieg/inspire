// REQ-587 d6b: the client of the run-plan routes (app/backend/lib/runPlans.js). Every call takes the settings of the page
// ({ token, databricksHost, inspireDatabase, warehouseId }) as its last argument; launchPlan also takes the launch `params`.
import { makeApiFetch, makeApiPostJson } from './apiClient.js';

const BASE = '/api/inspire/runplans';
const where = (ctx = {}) => ({ inspire_database: ctx.inspireDatabase || '', warehouse_id: ctx.warehouseId || '' });
const auth = (ctx = {}) => ({ token: ctx.token, databricksHost: ctx.databricksHost });

export async function listRuns(sessionId, ctx = {}) {
  const query = new URLSearchParams({ ...where(ctx), ...(sessionId ? { session_id: String(sessionId) } : {}) });
  const got = await makeApiFetch(auth(ctx))(`${BASE}?${query}`);
  return got?.runs || [];
}

export const launchPlan = (runs, ctx = {}) => makeApiPostJson(auth(ctx))(`${BASE}/launch`, { ...where(ctx), params: ctx.params || {}, runs });
export const startRun = (planId, ctx = {}) => makeApiPostJson(auth(ctx))(`${BASE}/start`, { ...where(ctx), plan_id: planId });
export const cancelRun = (planId, ctx = {}) => makeApiPostJson(auth(ctx))(`${BASE}/cancel`, { ...where(ctx), plan_id: planId });
