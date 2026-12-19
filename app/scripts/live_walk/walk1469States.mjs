// REQ-1469: the run outcomes of a version are in the status body (runs.runs[].state, the job runs list); /implement/live lists active runs by life-cycle state only.
export const runStatesOf = (status) => ((status && status.runs && Array.isArray(status.runs.runs)) ? status.runs.runs : []).map((r) => String(r.state || '')).filter(Boolean);

// REQ-1469: the cleanup uses the App's own uninstall route (queueUninstall: the built version's spec with uninstall true), not a rebuilt spec,
// and a refusal is recorded with the answer's text so the cause is read from the result, not guessed from the status code.
export const UNINSTALL_PATH = '/api/inspire/implement/uninstall-one';
export const uninstallFailure = (res, version) => [`uninstall ${res && res.status} ${String((res && res.text) || '').slice(0, 400)} ${version || ''}`.trim()];
