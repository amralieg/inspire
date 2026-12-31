const { parseExactJson } = require('./exactJson');
const { liveUseCasesOf } = require('../../frontend/src/lib/liveUseCases.js');

function parseResultsJson(raw) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed = parseExactJson(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function executiveSummaryOf(results) {
  const value = results && typeof results === 'object' ? results.executive_summary : null;
  return typeof value === 'string' ? value.trim() : '';
}

function runResultsStatement(table, sessionId) {
  return {
    sql: `SELECT results_json FROM ${table} WHERE session_id = :sid LIMIT 1`,
    parameters: [{ name: 'sid', value: String(sessionId), type: 'BIGINT' }],
  };
}

// REQ-590: when the first use case reached the Monitoring board = the time of the first step (by result_json.event_at, else last_updated)
// after which the board's own rule (liveUseCasesOf) shows a use case. Null while none has landed. Stable: it never moves later as steps arrive.
const stepTime = (step) => String(step?.result_json?.event_at || step?.last_updated || '');
function firstUseCaseAt(steps) {
  const ordered = (Array.isArray(steps) ? steps : []).map((s, i) => [s, i]).sort((a, b) => stepTime(a[0]).localeCompare(stepTime(b[0])) || a[1] - b[1]).map(([s]) => s);
  for (let i = 0; i < ordered.length; i++) {
    if (liveUseCasesOf(ordered.slice(0, i + 1)).length) return stepTime(ordered[i]) || null;
  }
  return null;
}

const runStartStatement = (ledgerTable, sessionId) => ({
  sql: `SELECT CAST(min(started_at) AS STRING) AS run_started_at FROM ${ledgerTable} WHERE session_id = ${sessionId}`,
  parameters: null,
});

function ttfucSeconds(steps, runStartedAt) {
  const { utcMs } = require('./sqlInputs');
  const start = utcMs(runStartedAt);
  const first = Date.parse(firstUseCaseAt(steps) || '');
  if (!Number.isFinite(first) || !Number.isFinite(start)) return null;
  return Math.max(0, Math.round((first - start) / 1000));
}

module.exports = { parseResultsJson, executiveSummaryOf, runResultsStatement, firstUseCaseAt, ttfucSeconds, runStartStatement };
