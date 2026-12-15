import test from 'node:test'; import assert from 'node:assert/strict';
import { findKey, runIdFromSubmit, appUrlFromHistory, genieAnswered, vibeShows, runIdFromHistory } from '../walk189lib.mjs';
test('runIdFromSubmit reads a nested run id as a string', () => { assert.equal(runIdFromSubmit({ ok: true, build: { run_id: 123 } }), '123'); });
test('runIdFromSubmit is null with no run (waiting_for_access)', () => { assert.equal(runIdFromSubmit({ waiting_for_access: true, tables: ['a'] }), null); assert.equal(runIdFromSubmit(null), null); });
test('findKey searches arrays', () => { assert.equal(findKey({ a: [{ b: { x: 7 } }] }, ['x']), 7); });
test('appUrlFromHistory picks the use case and needs an http URL', () => {
  const b = { latest: [{ use_case_id: 'u1', app_url: '' }, { use_case_id: 'u2', app_url: 'https://app.example/x' }], history: [{ use_case_id: 'u1', app_url: 'https://app.example/y' }] };
  assert.equal(appUrlFromHistory(b, 'u2'), 'https://app.example/x'); assert.equal(appUrlFromHistory(b, 'u1'), 'https://app.example/y');
  assert.equal(appUrlFromHistory({ latest: [{ use_case_id: 'u1', app_url: 'not a url' }] }, 'u1'), null); assert.equal(appUrlFromHistory({}, 'u1'), null);
});
test('genieAnswered: grown text passes; same text, short text and error text fail', () => {
  const q = 'How many rows?';
  assert.equal(genieAnswered('page', `page${q}There are 583 rows in the scoped view.`, q), true);
  assert.equal(genieAnswered('page', `page${q}`, q), false);
  assert.equal(genieAnswered('page', `page${q}ok`, q), false);
  assert.equal(genieAnswered('page', `page${q}Something went wrong while answering the question.`, q), false);
  assert.equal(genieAnswered('page', `page${q}Reading your question...6 s so far: answers usually take 20 to 90 seconds`, q), false); // the waiting card is not an answer
});
test('vibeShows needs the marker after and not before, any case', () => {
  assert.equal(vibeShows('Orders', 'Orders Sunrise', 'sunrise'), true);
  assert.equal(vibeShows('Sunrise', 'Sunrise', 'sunrise'), false);
  assert.equal(vibeShows('Orders', 'Orders', 'sunrise'), false);
});
test('runIdFromHistory takes the newest run created at or after the click, never an older build', () => {
  const b = { latest: [{ use_case_id: 'u1', created_at: '2026-12-15T10:00:00Z', run_id: 1 }, { use_case_id: 'u1', created_at: '2026-12-15T11:13:00Z', run_id: 2 }, { use_case_id: 'u2', created_at: '2026-12-15T11:14:00Z', run_id: 3 }] };
  assert.equal(runIdFromHistory(b, '2026-12-15T11:12:46Z', 'u1'), '2');
  assert.equal(runIdFromHistory(b, '2026-12-15T11:12:46Z'), '3');
  assert.equal(runIdFromHistory({ latest: [{ use_case_id: 'u1', created_at: '2026-12-15T10:00:00Z', run_id: 1 }] }, '2026-12-15T11:12:46Z', 'u1'), null);
  assert.equal(runIdFromHistory({ latest: [{ use_case_id: 'u1', created_at: '2026-12-15T11:13:00Z' }] }, '2026-12-15T11:12:46Z', 'u1'), null);
});
