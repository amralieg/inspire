// REQ-594j: the run value counts every MVP build (built, built with warnings, being built), not only those that measured a value.
const test = require('node:test');
const { HOST } = require('./support/testHost'); // sync Q-C22-5
const assert = require('node:assert/strict');
const VT = require('../lib/valueTotals');

const run = (builds) => VT.runOf({ ids: ['a', 'b', 'c', 'd'], saved: new Map(), estimates: {}, noTable: new Set(), builds }).use_cases;

test('a ready_with_warnings build counts as an MVP though it measured nothing', () => {
  assert.equal(VT.runValueOf(run({ a: 'ready_with_warnings' })).n_mvps, 1);
});

test('ready, queued and building count; failed and no build do not', () => {
  assert.equal(VT.runValueOf(run({ a: 'ready', b: 'queued', c: 'building_outputs', d: 'failed' })).n_mvps, 3);
  assert.equal(VT.runValueOf(run({})).n_mvps, 0);
});
