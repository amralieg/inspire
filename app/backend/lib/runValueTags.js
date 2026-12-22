// REQ-629: two value tags on every run job, in thousands: what discovery saved against consultant cost, and the provisional value at stake.
const { consultantSaved } = require('../../frontend/src/lib/consultantSaved.js');
const { parseExactJson } = require('./exactJson');
const { requireInt64Id, jsonWithInt64Ids } = require('./int64Id');

const COST_TAG = 'dbx_inspire_ai_discovery_cost_saved_thousands';
const STAKE_TAG = 'dbx_inspire_ai_provisional_value_at_stake_thousands';
const thousands = (amount) => (Number.isFinite(Number(amount)) ? String(Math.round(Math.max(0, Number(amount)) / 1000)) : '0');

// The default rates, never a person's own: a tag belongs to the job, not to a viewer.
function valueTagParts({ atStake = 0, counts = {} } = {}) {
  return { [COST_TAG]: thousands(consultantSaved(counts).amount), [STAKE_TAG]: thousands(atStake) };
}

// The run value as one number: the one currency's total, or the unified total when the run mixes currencies (rates[code] = units of the base per 1 code).
function unifiedAmount(value = {}) {
  const totals = value.totals || [];
  if (!value.rates) return totals.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  return totals.reduce((sum, t) => sum + (Number(t.amount) || 0) * (t.currency === value.currency ? 1 : Number(value.rates[t.currency]) || 0), 0);
}

// jobs/update replaces the whole tags map, so the job's own tags are read first and kept; nothing is written when both numbers already match.
async function refreshJobValueTags({ dbFetch, host, token, jobId, atStake, counts }) {
  const id = requireInt64Id(jobId, 'job_id');
  const got = await dbFetch(host, token, `/api/2.1/jobs/get?job_id=${encodeURIComponent(id)}`);
  if (!got.ok) return false;
  const have = (parseExactJson(await got.text()).settings || {}).tags || {};
  const want = valueTagParts({ atStake, counts });
  if (Object.entries(want).every(([key, value]) => have[key] === value)) return false;
  const put = await dbFetch(host, token, '/api/2.1/jobs/update', { method: 'POST', body: jsonWithInt64Ids({ job_id: id, new_settings: { tags: { ...have, ...want } } }, ['job_id']) });
  return put.ok;
}

// A terminal run is polled by every page that shows it: its tags are refreshed once per process, a value save refreshes again on its own.
const refreshedRuns = new Set();
const firstRefresh = (runId) => !refreshedRuns.has(String(runId)) && !!refreshedRuns.add(String(runId));

module.exports = { firstRefresh, COST_TAG, STAKE_TAG, valueTagParts, unifiedAmount, refreshJobValueTags };
