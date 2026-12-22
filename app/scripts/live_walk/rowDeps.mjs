// REQ-1147: rows that need a run are never reported as passed or silently skipped while the run is not finished: each is BLOCKED and names the run and its state.
const DONE = /^(complete|completed|done|success|succeeded)$/i;
export function blockOnRun(rowIds, run) {
  if (run && DONE.test(String(run.state || '').trim())) return [];
  return rowIds.map((id) => ({ id, rag: 'BLOCKED', cause: `run ${run && run.id ? run.id : '(none)'} is ${run && run.state ? run.state : 'not found'}` }));
}
