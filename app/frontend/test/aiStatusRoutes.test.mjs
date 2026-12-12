import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isAiRoute, trackAi, aiStatus, aiLabel } from '../src/lib/aiStatus.js';

// REQ-553: the header's "AI: working" must cover every route whose server handler asks the chat model, not only the value routes.
const MODEL_ROUTES = [
  '/api/inspire/implement/describe-focus', '/api/inspire/plan/sort', '/api/inspire/scope/classify',
  '/api/inspire/domains/propose', '/api/inspire/usecases/assign',
];
const serverSource = ['implementRoutes.js', 'lib/wizPlanRoutes.js', 'lib/scopeClassify.js', 'lib/scopeDomains.js', 'lib/scopeAssign.js']
  .map((f) => readFileSync(new URL(`../../backend/${f}`, import.meta.url), 'utf8')).join('\n');

test('REQ-553: every wizard and focus route that asks the model is counted as an AI call (query string ignored)', () => {
  for (const route of MODEL_ROUTES) {
    assert.ok(serverSource.includes(`'${route}'`), `${route} is still a server route`);
    assert.equal(isAiRoute(route), true, `${route} is an AI route`);
    assert.equal(isAiRoute(`${route}?warehouse_id=w1`), true, `${route} with a query string`);
  }
  assert.equal(isAiRoute('/api/inspire/runs'), false, 'a plain read is not an AI call');
});

test('REQ-553: a pending wizard model call reads working, and a failed one reads unavailable', async () => {
  let release;
  const pending = trackAi('/api/inspire/plan/sort', () => new Promise((r) => { release = r; }));
  assert.equal(aiLabel(aiStatus()), 'working');
  release('ok');
  await pending;
  assert.equal(aiLabel(aiStatus()), 'ready');
  await assert.rejects(trackAi('/api/inspire/scope/classify', async () => { throw new Error('model down'); }));
  assert.equal(aiLabel(aiStatus()), 'unavailable');
});
