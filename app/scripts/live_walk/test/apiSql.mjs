export const apiSql = (api) => async (statement) => {
  const r = await api('/api/2.0/sql/statements', { method: 'POST', body: JSON.stringify({ statement }) });
  return { state: r.j?.status?.state || `http ${r.status}`, rows: r.j?.result?.data_array || [], error: r.j?.status?.error?.message || '' };
};
