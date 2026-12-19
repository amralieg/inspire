'use strict';
// REQ-595a: a fresh Discover run leaves rows with no saved value, so the order walk must save values on rows before it reads the order.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(__dirname, '..', '..', 'scripts', 'live_walk');
const walk = fs.readFileSync(path.join(dir, 'walkc104w99.mjs'), 'utf8');

test('walkc104w99 saves values through the Calculate wizard before the 595a order row', () => {
  const seed = walk.indexOf('await seedValues()');
  const row = walk.indexOf("await row('REQ-595a'");
  assert.ok(seed > 0 && row > seed, 'seedValues must run before the REQ-595a row');
  assert.match(walk, /Calculate value/);
  assert.match(walk, /Accept and save/);
});

test('the shared wizard stepper lives in walkpick, once', () => {
  assert.match(fs.readFileSync(path.join(dir, 'walkpick.mjs'), 'utf8'), /export async function stepThrough/);
  assert.doesNotMatch(fs.readFileSync(path.join(dir, 'journey.mjs'), 'utf8'), /async function stepThrough/);
});
