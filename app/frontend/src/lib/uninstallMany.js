import { IMPLEMENT_DONE_STATUSES } from './implementWizard.js';

// REQ-802: the ticked use cases that have a built App (the only ones "Uninstall N Apps" acts on).
export const builtOnly = (ids, latestById) => ids.filter((id) => IMPLEMENT_DONE_STATUSES.includes(String(latestById?.[id]?.status || '')));

// REQ-802: runs `worker(row)` over the rows, at most `limit` at a time. A row that throws is marked failed and the rest go on;
// onRow(key, patch) reports each change ('working', then 'done' or 'failed' with the plain message).
export async function runRows(rows, worker, onRow, limit = 3) {
  const queue = [...rows];
  const take = async () => {
    for (let row = queue.shift(); row; row = queue.shift()) {
      onRow(row.key, { state: 'working', error: '' });
      try {
        await worker(row);
        onRow(row.key, { state: 'done' });
      } catch (err) {
        onRow(row.key, { state: 'failed', error: (err && err.message) || 'go/inspire could not queue this uninstall.' });
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, rows.length) }, take));
}

// REQ-800: the rows of the confirm from the uninstall plan: the ticked use cases that have an App, then the unticked ones that share an App with them.
// A use case the plan lists as shared that is also ticked is one row, never two (it would be uninstalled twice and share one result).
export function planRows(ucs, sessionId, got) {
  const built = new Set((got?.items || []).filter((i) => i.built).map((i) => i.use_case_id));
  const own = ucs.filter((u) => built.has(u.id)).map((u) => ({ key: `${sessionId}|${u.id}`, sessionId, id: u.id, name: u.name, shared: false }));
  const seen = new Set(own.map((r) => r.key));
  const extra = (got?.shared || []).map((u) => ({ key: `${u.session_id}|${u.use_case_id}`, sessionId: String(u.session_id), id: u.use_case_id, name: u.name || u.use_case_id, shared: true }))
    .filter((r) => !seen.has(r.key) && seen.add(r.key));
  return [...own, ...extra];
}
