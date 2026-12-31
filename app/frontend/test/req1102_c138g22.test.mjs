import test from 'node:test';
import assert from 'node:assert/strict';
import { splitReadable, withoutTables, leftOutText } from '../src/lib/readableTables.js';

// REQ-1102: a table the person cannot read is left out and named; it is never treated as readable because the check said nothing.
test('REQ-1102 one check call; every table it names unreadable is left out, in any case; the rest are kept (must-keep)', async () => {
  let calls = 0;
  const check = async () => { calls += 1; return { ok: false, unreadable: ['MAIN.S.LOCKED'], error: 'denied' }; };
  const r = await splitReadable(['main.s.orders', 'main.s.locked'], check);
  assert.deepEqual(r, { kept: ['main.s.orders'], left: ['main.s.locked'], error: '' });
  assert.equal(calls, 1);
});

test('REQ-1102 a refusal that names no table is an error with nothing kept, never a list of readable tables (must-fail)', async () => {
  const r = await splitReadable(['main.s.a'], async () => ({ ok: false, error: 'timeout' }));
  assert.deepEqual(r.kept, []);
  assert.deepEqual(r.left, []);
  assert.match(r.error, /could not check which tables you can read: timeout/);
  assert.deepEqual(await splitReadable(['main.s.a'], async () => ({ ok: true })), { kept: ['main.s.a'], left: [], error: '' });
});

test('REQ-1102 the run input drops left-out tables from domains, subdomains, hubs and links; the text counts them', () => {
  const input = { domains: [{ tables: ['a.b.x', 'a.b.y'], subdomains: [{ tables: ['A.B.X', 'a.b.z'] }] }], hubs: ['a.b.x'], tables: ['a.b.x', 'a.b.y'], links: [{ from: 'a.b.x', to: 'a.b.y' }, { from: 'a.b.y', to: 'a.b.z' }] };
  const out = withoutTables(input, ['a.b.x']);
  assert.deepEqual(out.domains[0].tables, ['a.b.y']);
  assert.deepEqual(out.domains[0].subdomains[0].tables, ['a.b.z']);
  assert.deepEqual(out.hubs, []);
  assert.deepEqual(out.links, [{ from: 'a.b.y', to: 'a.b.z' }]);
  assert.equal(leftOutText(1), '1 table left out: you cannot read it');
  assert.equal(leftOutText(2), '2 tables left out: you cannot read them');
});
