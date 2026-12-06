// REQ-BIG-01: a screen's read runs through the real executor (lib/sqlStatements) against a workspace whose INLINE answer is over the 25 MiB
// cap, so the read only succeeds when the executor repeats it as EXTERNAL_LINKS. `wire(inner, log)` wraps a test executeSql that answers { rows }.
const { createExecuteSql } = require('../../lib/sqlStatements');

const CAP = 'Inline byte limit exceeded. Statements executed with disposition=INLINE can have a result size of at most 26214400 bytes';

function overflowFetch(rows, log, sql) {
  const columns = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const dbFetch = async (_h, _t, apiPath, options = {}) => {
    if (options.method !== 'POST') return { ok: true, json: async () => ({}) };
    const { disposition } = JSON.parse(options.body);
    log.push({ disposition, sql });
    if (disposition === 'INLINE') return { ok: true, json: async () => ({ statement_id: 'big', status: { state: 'FAILED', error: { message: CAP } } }) };
    return { ok: true, json: async () => ({ statement_id: 'big', status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: columns.map((name) => ({ name })) } },
      result: { external_links: [{ chunk_index: 0, external_link: 'https://store.example/chunk0' }] } }) };
  };
  const fetchExternal = async () => ({ ok: true, json: async () => rows.map((r) => columns.map((c) => (r[c] === undefined ? null : r[c]))) });
  return { dbFetch, fetchExternal, columns };
}

function wire(inner, log) {
  return async (...call) => {
    const answered = await inner(...call);
    if (!answered || !Array.isArray(answered.rows)) return answered;
    const sql = String(call[3]);
    const { dbFetch, fetchExternal, columns } = overflowFetch(answered.rows, log, sql);
    const got = await createExecuteSql(dbFetch, { fetchExternal, sleep: async () => {} })(call[0], call[1], call[2], sql, call[4], call[5]);
    return { ...answered, rows: got.result.data_array.map((a) => Object.fromEntries(columns.map((c, i) => [c, a[i]]))) };
  };
}

module.exports = { wire, CAP };
