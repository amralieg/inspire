import test from 'node:test'; import assert from 'node:assert/strict';
import { findKey, runIdFromSubmit, appUrlFromHistory, genieAnswered, vibeShows } from '../walk189lib.mjs';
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
});
test('vibeShows needs the marker after and not before, any case', () => {
  assert.equal(vibeShows('Orders', 'Orders Sunrise', 'sunrise'), true);
  assert.equal(vibeShows('Sunrise', 'Sunrise', 'sunrise'), false);
  assert.equal(vibeShows('Orders', 'Orders', 'sunrise'), false);
});
