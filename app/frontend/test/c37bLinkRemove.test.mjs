// C36-W1b-03 (T-587-UI-05): one Remove on the Links step is a single O(N) pass.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { removeLink } from '../src/lib/tableRelationships.js';

test('C36-W1b-03: removing one of 96,831 links over 4,852 tables takes under 300 ms, flags only that link, and the Remove buttons use it', () => {
  const N = 4852;
  const tables = Array.from({ length: N }, (_, i) => `main.s${i % 60}.t${i}`);
  const all = Array.from({ length: 96831 }, (_, i) => ({
    from: { table: tables[i % N], column: 'c' + i },
    to: { table: tables[(i * 7 + 1) % N], column: 'id' },
    source: i % 3 ? 'matching column name' : 'declared FK',
  }));
  all.push({ from: { table: tables[0], column: 'u1' }, to: { table: tables[1], column: 'id' }, source: 'user' });
  all.push({ from: { table: tables[2], column: 'u2' }, to: { table: tables[3], column: 'id' }, source: 'user' });

  const t0 = performance.now();
  const out = removeLink(all, all[500]);
  assert.ok(performance.now() - t0 < 300);
  assert.equal(out.length, all.length);
  assert.equal(out[500].removed, true);
  for (let i = 0; i < all.length; i++) if (i !== 500) { assert.ok(out[i] === all[i]); assert.equal(out[i].removed, undefined); }

  const user = all[all.length - 1];
  const out2 = removeLink(all, user);
  assert.equal(out2.length, all.length - 1);
  assert.ok(!out2.includes(user));

  const src = readFileSync(new URL('../src/components/startWizard/WizardJoins.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /onRelationships\(kept\.filter/);
  assert.match(src, /removeLink\(/);
});
