export const GRANT_CHANNEL = Symbol('grant-channel');

export const firstKeyword = (statement) => (String(statement).replace(/^(?:\s+|--[^\n]*\n?|\/\*[\s\S]*?\*\/)+/, '').match(/^[A-Za-z_]+/) || [''])[0].toUpperCase();
export const issuesGrant = (statement) => /(?:^|;)\s*GRANT\b/i.test(String(statement)) || firstKeyword(statement) === 'GRANT';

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
    return run(statement);
  };
  return { sql, [GRANT_CHANNEL]: run };
}
