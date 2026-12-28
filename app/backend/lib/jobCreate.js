async function createJobWithRunAsFallback(send, payload) {
  const first = await send(payload);
  if (first.status !== 403 || !payload.run_as) return first;
  const { run_as: _unused, ...asApp } = payload;
  return send(asApp);
}

module.exports = { createJobWithRunAsFallback };
