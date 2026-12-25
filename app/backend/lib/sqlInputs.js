
const UNSAFE_IDENTIFIER_RE = /[`\u0000-\u001f\u007f]/;
const SINCE_RE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d{1,9})?(Z|[+-]\d{2}:?\d{2})?$/;

const INSPIRE_DB_SHAPE = 'Pick catalog.schema for the go/inspire database, for example main.inspire, in Settings.';
const USE_CASE_ID_SHAPE = 'That use case id is not one go/inspire made. Pick the use case again in Review.';
const noSessionText = (sid) => `go/inspire has no run ${sid} in this go/inspire database. Pick a run in Review.`;

function splitInspireDatabase(inspire_database) {
  if (!inspire_database || typeof inspire_database !== 'string') return null;
  const parts = inspire_database.trim().split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  if (parts.some((part) => part.length > 255 || UNSAFE_IDENTIFIER_RE.test(part))) return null; // Unity Catalog names are at most 255 chars
  return { catalog: parts[0], schema: parts[1] };
}

function isTimestampText(value) {
  return typeof value === 'string' && SINCE_RE.test(value.trim());
}

const OLD_STEP_COLUMNS =
  'step_id, session_id, last_updated, stage_name, step_name, sub_step_name, progress_increment, message, status, result_json';
// event_id is the per-row uuid the agent writes; older __inspire_step tables do not have the column.
const STEP_COLUMNS = OLD_STEP_COLUMNS.replace('step_id,', 'step_id, event_id,');

// The cursor re-reads a 5 s overlap: last_updated is a per-writer batch time, so with 2 writers a later-committed
// batch can carry an earlier last_updated. The client merge dedupes the re-read rows.
function stepsStatement(table, sessionId, since, columns = STEP_COLUMNS, only = null) {
  // only: { stage, forms } narrows the read to one stage and to the rows that name the use case (any stored form of its id), so a session of
  // hundreds of use cases never sends every other use case's steps (REQ-619).
  const narrow = only ? [{ name: 'stage', value: only.stage, type: 'STRING' }, ...only.forms.map((f, i) => ({ name: `f${i}`, value: `%${String(f).replace(/[\\%_]/g, '\\$&')}%`, type: 'STRING' }))] : [];
  const byForm = only && only.forms.length ? ` AND (${only.forms.map((_, i) => `result_json LIKE :f${i} OR step_name LIKE :f${i} OR sub_step_name LIKE :f${i}`).join(' OR ')})` : '';
  const where = only ? ` AND stage_name = :stage${byForm}` : '';
  if (sessionId && since) {
    return {
      sql: `SELECT ${columns} FROM ${table} WHERE session_id = ${sessionId} AND last_updated > CAST(:since AS TIMESTAMP) - INTERVAL 5 SECONDS${where} ORDER BY last_updated, step_id`,
      parameters: [{ name: 'since', value: String(since).trim(), type: 'STRING' }, ...narrow],
    };
  }
  if (sessionId) {
    return { sql: `SELECT ${columns} FROM ${table} WHERE session_id = ${sessionId}${where} ORDER BY last_updated, step_id`, parameters: narrow.length ? narrow : null };
  }
  return { sql: `SELECT ${columns} FROM ${table} ORDER BY last_updated DESC, step_id DESC LIMIT 100`, parameters: null };
}

const isMissingEventIdColumn = (err) => /event_id/i.test(String(err?.message || '')) && /UNRESOLVED_COLUMN|cannot be resolved|not found|does not exist/i.test(String(err?.message || ''));

// Tables known to lack event_id: the failing call happens once per table per process, not on every poll.
const tablesWithoutEventId = new Set();

async function queryStepRows(execute, table, sessionId, since) {
  const run = (columns) => {
    const statement = stepsStatement(table, sessionId, since, columns);
    return execute(statement.sql, statement.parameters);
  };
  if (tablesWithoutEventId.has(table)) return run(OLD_STEP_COLUMNS);
  try {
    return await run(STEP_COLUMNS);
  } catch (err) {
    if (!isMissingEventIdColumn(err)) throw err;
    tablesWithoutEventId.add(table);
    return run(OLD_STEP_COLUMNS);
  }
}

const stageBusyStatement = (ledgerTable, sessionId) => ({
  sql: `SELECT stage, CAST(started_at AS STRING) AS started_at, CAST(ended_at AS STRING) AS ended_at, duration_ms FROM ${ledgerTable} WHERE session_id = ${sessionId} AND stage IS NOT NULL`,
  parameters: null,
});

const utcMs = (v) => (v == null ? NaN : Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(String(v)) ? String(v) : `${String(v).replace(' ', 'T')}Z`));

function stageBusyOf(rows) {
  const spans = new Map();
  for (const r of Array.isArray(rows) ? rows : []) {
    const from = utcMs(r.started_at);
    const to = utcMs(r.ended_at);
    const own = Number(r.duration_ms);
    const span = Number.isFinite(from) && Number.isFinite(to) && to >= from ? [from, to] : (Number.isFinite(from) && Number.isFinite(own) && own >= 0 ? [from, from + own] : null);
    if (!span) continue;
    if (!spans.has(r.stage)) spans.set(r.stage, []);
    spans.get(r.stage).push(span);
  }
  return [...spans.entries()].map(([name, list]) => {
    list.sort((a, b) => a[0] - b[0]);
    let ms = 0; let end = -Infinity;
    for (const [a, b] of list) { ms += Math.max(0, b - Math.max(a, end)); end = Math.max(end, b); }
    return { name, first: list[0][0], ms };
  }).sort((a, b) => a.first - b.first).map(({ name, ms }) => ({ name, ms }));
}

module.exports = { utcMs, stageBusyStatement, stageBusyOf, INSPIRE_DB_SHAPE, USE_CASE_ID_SHAPE, noSessionText, splitInspireDatabase, isTimestampText, stepsStatement, queryStepRows };
