const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const OWNER = 'owner@example.com';
const READER = 'reader@example.com';
const body = (archived) => ({ inspire_database: S.APP_DB, warehouse_id: 'wh1', session_id: '7601', use_case_id: 'N01-U01', archived });
const updates = () => S.state.calls.filter((c) => /UPDATE .*__inspire_usecases.* SET user_archived/.test(c.statement));

test('REQ-020: archiving writes user_archived on the use case row, unarchiving clears it, and the use case list returns it', async () => {
  S.reset({ launchers: { 7601: OWNER }, sessionLaunchers: { 7601: OWNER },
    listedUseCases: [{ session_id: '7601', id: 'N01-U01', use_case: 'Forecast demand', user_archived: 'true' }, { session_id: '7601', id: 'N01-U02', use_case: 'Plan stock' }] });
  const on = await S.request('POST', '/api/inspire/usecase-archive', { person: OWNER, body: body(true) });
  assert.equal(on.status, 200, on.text.slice(0, 300));
  const off = await S.request('POST', '/api/inspire/usecase-archive', { person: OWNER, body: body(false) });
  assert.equal(off.status, 200, off.text.slice(0, 300));
  const written = updates().map((c) => [c.statement, (JSON.parse(c.raw).parameters || []).map((p) => [p.name, p.value, p.type])]);
  assert.equal(written.length, 2, JSON.stringify(written));
  for (const [sql] of written) assert.match(sql, /WHERE session_id = 7601 AND id = :id$/);
  assert.deepEqual(written.map(([, params]) => params), [
    [['archived', 'true', 'BOOLEAN'], ['id', 'N01-U01', 'STRING']],
    [['archived', 'false', 'BOOLEAN'], ['id', 'N01-U01', 'STRING']],
  ]);
  const q = new URLSearchParams({ inspire_database: S.APP_DB, warehouse_id: 'wh1', session_id: '7601' });
  const list = await S.request('GET', `/api/inspire/usecases?${q}`, { person: OWNER });
  assert.equal(list.status, 200, list.text.slice(0, 300));
  const byId = Object.fromEntries(JSON.parse(list.text).usecases.map((u) => [u.id, u.archived]));
  assert.deepEqual(byId, { 'N01-U01': true, 'N01-U02': null });
});

test('REQ-020: a value that is not true or false is refused before any write, and a reader who did not launch the session is refused (must-exclude)', async () => {
  S.reset({ launchers: { 7601: OWNER }, sessionLaunchers: { 7601: OWNER } });
  const bad = await S.request('POST', '/api/inspire/usecase-archive', { person: OWNER, body: body('yes') });
  assert.equal(bad.status, 400, bad.text.slice(0, 300));
  const reader = await S.request('POST', '/api/inspire/usecase-archive', { person: READER, body: body(true) });
  assert.equal(reader.status, 403, reader.text.slice(0, 300));
  assert.equal(updates().length, 0);
});
