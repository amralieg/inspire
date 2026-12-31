const { AsyncLocalStorage } = require('node:async_hooks');
const { parseExactJson } = require('./exactJson');

function createRequestReads(dbFetch) {
  const scope = new AsyncLocalStorage();
  const answerOf = async (resp) => {
    const text = await resp.text();
    return { ok: resp.ok, status: resp.status, headers: resp.headers, text: async () => text, json: async () => parseExactJson(text) };
  };
  const fetchOnce = (host, token, path, opts = {}) => {
    const reads = scope.getStore();
    const method = String(opts.method || 'GET').toUpperCase();
    if (!reads || method !== 'GET' || opts.body) return dbFetch(host, token, path, opts);
    const key = `${host}\n${token}\n${path}`;
    if (!reads.has(key)) reads.set(key, dbFetch(host, token, path, opts).then(answerOf));
    return reads.get(key);
  };
  return { fetch: fetchOnce, within: (run) => scope.run(new Map(), run) };
}

module.exports = { createRequestReads };
