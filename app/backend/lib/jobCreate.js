async function createJobWithRunAsFallback(dbFetch, host, token, payload) {
  const send = (body) => dbFetch(host, token, '/api/2.1/jobs/create', { method: 'POST', body: JSON.stringify(body) });
  const first = await send(payload);
  if (first.status !== 403 || !payload.run_as) return first;
  const { run_as: _unused, ...asApp } = payload;
  return send(asApp);
}

module.exports = { createJobWithRunAsFallback };
