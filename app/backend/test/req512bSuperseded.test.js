'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ledger = fs.readFileSync(path.resolve(__dirname, '..', '..', 'docs', 'requirements', 'ledger.md'), 'utf8');
const row = (id) => ledger.split('\n').find((l) => l.startsWith(`| ${id} |`));

test('REQ-512b: the row records that REQ-512c and REQ-512e superseded its under-name actions and left-of-name boxes', () => {
  const r = row('REQ-512b');
  assert.ok(r, 'row exists');
  assert.match(r, /SUPERSEDED by REQ-512c/);
  assert.match(r, /REQ-512e/);
  assert.match(r, /row actions under name/);
  assert.match(r, /boxes left of name/);
});

test('REQ-512b: the superseding rows are DONE and place the boxes to the right and the actions in columns', () => {
  assert.match(row('REQ-512c'), /put the boxes to the right/);
  assert.match(row('REQ-512c'), /\| DONE \|/);
  assert.match(row('REQ-512e'), /Build MVP \+ Generate docs columns/);
  assert.match(row('REQ-512e'), /\| DONE \|/);
});
