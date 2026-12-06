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
