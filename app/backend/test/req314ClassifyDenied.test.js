'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { registerScopeClassifyRoute } = require('../lib/scopeClassify');

const DENIED = '[INSUFFICIENT_PERMISSIONS] User does not have USE CATALOG on Catalog \'locked\'.';

async function ask(failure) {
  let handler;
  const app = { post: (path, guard, fn) => { handler = fn; } };
  registerScopeClassifyRoute(app, {
    requireToken: (req, res, next) => next(),
    sqlResultToObjects: (r) => r,
    executeSql: async () => { throw new Error(failure); },
    chatModel: async () => ({}),
    labelProgress: { track: async (id, person, run) => run(() => {}) },
  });
  const out = {};
  const res = { req: { headers: {} }, status(c) { out.status = c; return this; }, json(b) { out.body = b; return this; } };
  await handler({ body: { warehouse_id: 'wh1' }, headers: {}, dbHost: 'h', dbToken: 't' }, res);
  return out;
}

test('REQ-314: a permission refusal while classifying answers 403 with its message, a plain failure stays a try-again line', async () => {
  const denied = await ask(DENIED);
  assert.equal(denied.status, 403);
  assert.match(denied.body.error, /INSUFFICIENT_PERMISSIONS|USE CATALOG/);
  const other = await ask('Statement timed out');
  assert.notEqual(other.status, 403);
  assert.match(other.body.error, /Try again/);
});
