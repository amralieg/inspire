// REQ-1469: the run outcomes of a version are in the status body (runs.runs[].state, the job runs list); /implement/live lists active runs by life-cycle state only.
export const runStatesOf = (status) => ((status && status.runs && Array.isArray(status.runs.runs)) ? status.runs.runs : []).map((r) => String(r.state || '')).filter(Boolean);
