// REQ-1534: tag every App, job, dashboard, Genie space and alert a walk creates, the moment it is created.
// walk_job.py deletes everything recorded here in a finally (pass, fail or kill). kind: app | job | dashboard | genie | alert | schema.
import { appendFileSync } from 'node:fs';
export const ASSET_KINDS = ['app', 'job', 'dashboard', 'genie', 'alert', 'schema'];
export function recordAsset(kind, id, ledger = process.env.WALK_ASSET_LEDGER) {
  if (!ASSET_KINDS.includes(kind)) throw new Error(`recordAsset: unknown kind ${kind}`);
  if (!id) throw new Error('recordAsset: empty id');
  if (ledger) appendFileSync(ledger, `${kind}:${id}\n`);
  return Boolean(ledger);
}

// The columns of an /api/inspire/implement/status history row that name an asset the build created, and the kind each one is.
const STATUS_COLUMNS = [['job_id', 'job'], ['dashboard_id', 'dashboard'], ['genie_space_id', 'genie'], ['alert_id', 'alert'], ['app_name', 'app']];
/** The [kind, id] pairs a status answer names (every history row and `latest`). Pure. */
export function assetsFromStatus(json) {
  const rows = [...(Array.isArray(json?.history) ? json.history : []), ...(json?.latest ? [json.latest] : [])];
  const out = new Map();
  for (const row of rows) for (const [col, kind] of STATUS_COLUMNS) { const v = row && row[col]; if (v !== undefined && v !== null && String(v).trim() !== '') out.set(`${kind}:${v}`, [kind, String(v).trim()]); }
  return [...out.values()];
}
/** Records every asset a status answer names; returns the pairs. Call it on every status read and right after every submit. */
export function recordFromStatus(json, ledger = process.env.WALK_ASSET_LEDGER) {
  const found = assetsFromStatus(json);
  for (const [kind, id] of found) recordAsset(kind, id, ledger);
  return found;
}
/** A run launch (POST /api/run, runplans/launch, implement/submit) answers job_id when it created a job: record it. */
export function recordFromLaunch(json, ledger = process.env.WALK_ASSET_LEDGER) {
  const id = json && json.job_id;
  if (id === undefined || id === null || String(id) === '') return false;
  return recordAsset('job', String(id), ledger);
}
/** Page walks: read the status of the session the walk built on and record what it names. */
export async function recordSessionStatus(page, { session, uc = '' }, ledger = process.env.WALK_ASSET_LEDGER) {
  const json = await page.evaluate(async ({ session, uc }) => {
    const d = await (await fetch('/api/defaults')).json().catch(() => ({}));
    const q = new URLSearchParams({ session_id: String(session), inspire_database: d.inspireDatabase || '', warehouse_id: d.warehouseId || '', ...(uc ? { use_case_id: uc } : {}) });
    return (await fetch(`/api/inspire/implement/status?${q}`)).json().catch(() => ({}));
  }, { session, uc });
  return recordFromStatus(json, ledger);
}
/** Page walks: every status answer the page itself reads is recorded too (page.on('response')). */
export function trackPage(page, ledger = process.env.WALK_ASSET_LEDGER) {
  page.on('response', async (r) => {
    try {
      const u = r.url();
      if (u.includes('/api/inspire/implement/status')) recordFromStatus(await r.json(), ledger);
      else if (r.request().method() === 'POST' && /\/api\/(run|inspire\/(implement\/submit|runplans\/launch))/.test(u)) recordFromLaunch(await r.json(), ledger);
    } catch { /* not json or page closed */ }
  });
}
