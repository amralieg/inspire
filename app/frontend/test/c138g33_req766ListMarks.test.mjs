// REQ-766: use cases pasted as a bulleted or numbered list keep their names clean; a name that only starts with a digit stays whole.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// src/lib imports are extensionless (Vite); node needs the .js, so retry a failed relative specifier with it.
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, next) {
  try { return await next(s, c); } catch (e) { if (s.startsWith('.') && !/\\.\\w+$/.test(s)) return next(s + '.js', c); throw e; }
}`));
const { parseUseCaseText } = await import('../src/lib/matchReport.js');
const { notUsedPhrases } = await import('../src/lib/matchPhrases.js');

test('REQ-766: bullets and numbers are list marks, not part of the use case name', () => {
  const got = parseUseCaseText('1. Predict churn: score each account\n- Track stock outs\n* Reorder timing\n2) Flag repeat refunds: weekly\n• Plan staffing');
  assert.deepEqual(got.map((u) => u.name), ['Predict churn', 'Track stock outs', 'Reorder timing', 'Flag repeat refunds', 'Plan staffing']);
  assert.equal(got[0].description, 'score each account');
});

test('REQ-766 must-keep: a name that starts with a digit or has a colon and no list mark is unchanged', () => {
  const got = parseUseCaseText('3D scan reuse: cut waste\n2026 plan\nQ3: forecast revenue');
  assert.deepEqual(got.map((u) => u.name), ['3D scan reuse', '2026 plan', 'Q3']);
  assert.equal(got[0].description, 'cut waste');
});

test('REQ-766: a numbered line does not list its mark as a phrase no use case covers', () => {
  assert.deepEqual(notUsedPhrases('1. Predict late deliveries, weekly to the ops lead\n2. Flag repeat refunds'), ['weekly to the ops lead']);
});
