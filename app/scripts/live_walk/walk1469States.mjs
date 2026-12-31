// REQ-1469: the run outcomes of a version are in the status body (runs.runs[].state, the job runs list); /implement/live lists active runs by life-cycle state only.
export const runStatesOf = (status) => ((status && status.runs && Array.isArray(status.runs.runs)) ? status.runs.runs : []).map((r) => String(r.state || '')).filter(Boolean);

// REQ-1469: the cleanup uses the App's own uninstall route (queueUninstall: the built version's spec with uninstall true), not a rebuilt spec,
// and a refusal is recorded with the answer's text so the cause is read from the result, not guessed from the status code.
export const UNINSTALL_PATH = '/api/inspire/implement/uninstall-one';
export const uninstallFailure = (res, version) => [`uninstall ${res && res.status} ${String((res && res.text) || '').slice(0, 400)} ${version || ''}`.trim()];

// REQ-1469: a version still running at the wait limit was recorded as bare WAITING, so three walks in a row could not say what it waited on.
// The row now carries the status, its message, the steps with their states and every run id with its state (1.5 KB cap), read with --read-only.
// REQ-1469: wk53r14's read-only walk waited the whole limit on a status body with no `latest` (no version recorded for this session and use case), and its detail came out empty.
// A body with no latest version is "no version", not "running": the walk says so at once and submits instead of waiting.
export const noVersion = (res) => !(res && res.json && res.json.latest);
// REQ-1469: a 401/403 answer is a refusal (the session is not the person's in the App's own database), never "no version".
export const statusRefused = (res) => Boolean(res) && (res.status === 401 || res.status === 403);
export const noVersionDetail = (res) => `no version recorded: GET status answered ${(res && res.status) || '?'} with ${String((res && res.text) || '').slice(0, 300)}`;
export const waitingDetail = (status) => {
  const l = (status && status.latest) || {};
  const steps = ((status && status.steps) || []).map((s) => `${s.name || s.step || s.id || '?'}=${s.state || s.status || '?'}`);
  const runs = ((status && status.runs && Array.isArray(status.runs.runs)) ? status.runs.runs : []).map((r) => `${r.run_id || '?'}:${r.state || r.life_cycle_state || '?'}`);
  return `WAITING status ${(status && status.status) || l.status || ''}; message ${String(l.status_message || '').slice(0, 300)}; steps ${steps.join(',')}; runs ${runs.join(',')}`.slice(0, 1500);
};
