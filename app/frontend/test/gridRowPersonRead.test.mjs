// REQ-593a R03 (C87-593A-REFUSAL): a table the person cannot read (browse-only: readable:false) is never Accessible, even when the App can read it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rowOf } from '../src/lib/gridRow.js';

test('browse-only table the App can read: not accessible, state person, Request asks for the person (must-fail before the fix)', () => {
  const r = rowOf('TABLE', 'c.s.t', 't', { readable: false, inspire_readable: true });
  assert.equal(r.accessible, false);
  assert.equal(r.state, 'person');
  assert.deepEqual(r.need, ['person']);
});

test('both can read: accessible; App cannot: amber; neither: person+inspire; unprobed person read: accessible (must-keep)', () => {
  assert.equal(rowOf('TABLE', 'c.s.t', 't', { readable: true, inspire_readable: true }).state, 'ok');
  assert.equal(rowOf('TABLE', 'c.s.t', 't', { readable: true, inspire_readable: false }).state, 'app');
  assert.deepEqual(rowOf('TABLE', 'c.s.t', 't', { readable: false, inspire_readable: false }).need, ['person', 'inspire']);
  assert.equal(rowOf('TABLE', 'c.s.t', 't', {}).accessible, true);
  assert.equal(rowOf('CATALOG', 'c', 'c', { inspire_readable: null }).unknown, true);
});
