// Monitor "Databricks job:" text that counts as a successful Discover run (labels come from frontend/src/lib/runState.js).
export const jobEndedOk = (s) => /^(Finished(?! with failures)|Ended$)|Succe|Terminated/i.test(String(s || '').trim());
