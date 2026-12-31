import test from 'node:test';
import assert from 'node:assert/strict';

test('REQ-1601: the run Download reads and makes the file for the run it is given, never the newest run', async () => {
  const urls = [];
  const posts = [];
  const saved = [];
  globalThis.document = { body: { appendChild() {} }, createElement: () => ({ click() { saved.push('click'); }, remove() {} }) };
  globalThis.URL.createObjectURL = () => 'blob:x';
  const results = { business_name: 'Cafe Sales', use_cases: [{ No: 'P01-U01', Name: 'Price elasticity', Statement: 'Stores sell a different mix.', Domain: 'Sales', Type: 'Risk' }] };
  const apiFetch = async (url) => { urls.push(url); return url.includes('/api/inspire/results') ? { results } : {}; };
  const apiPostJson = async (url, body) => { posts.push({ url, body }); return {}; };
  const { runDownload } = await import('../../src/lib/docgen/runDownload.js');
  await runDownload({ kind: 'xlsx', sessionId: 111, session: { session_id: 111 }, settings: { inspireDatabase: 'main.x', warehouseId: 'w1' }, apiFetch, apiPostJson });
  assert.ok(urls.length >= 1);
  for (const u of urls) assert.equal(new URLSearchParams(u.split('?')[1]).get('session_id'), '111', u);
  for (const p of posts) assert.equal(p.body.session_id, '111', p.url);
  assert.ok(saved.length >= 1, 'a file was handed to the browser');
});

test('REQ-1601: a Download with no run id reads nothing, because the server answers an empty session_id with the newest run', async () => {
  const urls = [];
  const apiFetch = async (url) => { urls.push(url); return { results: { use_cases: [{ No: 'P01-U01', Name: 'x', Domain: 'd', Type: 't' }] } }; };
  const { runDownload } = await import('../../src/lib/docgen/runDownload.js');
  for (const sessionId of ['', undefined, null, ' ', 'latest']) {
    await assert.rejects(runDownload({ kind: 'xlsx', sessionId, session: {}, settings: { inspireDatabase: 'main.x', warehouseId: 'w1' }, apiFetch, apiPostJson: async () => ({}) }), /Pick the run/);
  }
  assert.deepEqual(urls, []);
});
