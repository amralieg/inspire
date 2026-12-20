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
