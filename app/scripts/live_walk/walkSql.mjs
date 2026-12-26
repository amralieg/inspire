export const GRANT_CHANNEL = Symbol('grant-channel');
const EXECUTORS = new WeakSet();

export const issuesGrant = (statement) => /\bGRANT\b/i.test(String(statement));
export const issuesDynamicSql = (statement) => /\bEXECUTE\s+IMMEDIATE\b/i.test(String(statement));
export const isWalkExecutorSql = (sql) => EXECUTORS.has(sql);

export function walkSqlExecutor({ warehouse, host = process.env.WALK_HOST, token = process.env.WALK_TOKEN, fetchImpl = fetch } = {}) {
  const run = async (statement) => {
    const base = String(host || '').replace(/\/$/, '');
    const r = await fetchImpl(`${base}/api/2.0/sql/statements`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ warehouse_id: warehouse, statement, wait_timeout: '50s' }) });
    const j = await r.json().catch(() => ({}));
    return { state: j.status?.state || `http ${r.status}`, rows: j.result?.data_array || [], error: (j.status?.error?.message || j.message || '').slice(0, 300) };
  };
  const sql = async (statement) => {
    if (issuesGrant(statement)) throw new Error(`walk SQL refuses GRANT: ${String(statement).slice(0, 60)}`);
    if (issuesDynamicSql(statement)) throw new Error(`walk SQL refuses EXECUTE IMMEDIATE: ${String(statement).slice(0, 60)}`);
    return run(statement);
  };
  EXECUTORS.add(sql);
  return { sql, [GRANT_CHANNEL]: run };
}
