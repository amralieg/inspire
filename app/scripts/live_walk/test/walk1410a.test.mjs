import test from 'node:test'; import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { spec, startSession, sessionToRead } from '../walk1410a.mjs';
// REQ-1410: the walk must start a real session and read the Start call's own status; a 403 or a missing call must fail the row.
const run = (meta, rows = []) => {
  const a = { out: mkdtempSync(join(tmpdir(), 'w1410-')), tables: 'c.s.t' };
  const runner = (_node, argv) => { const out = argv[argv.indexOf('--out') + 1]; mkdirSync(out, { recursive: true }); writeFileSync(join(out, 'results.json'), JSON.stringify({ meta, rows })); return { status: 0 }; };
  return startSession(a, 1440, runner);
};
test('a 2xx POST /api/run that reached the Monitor is a pass', async () => {
  spec.start = run({ startCalls: ['POST /api/run 200'], launched: 'x', session: '7' });
  assert.deepEqual(await spec.expect(), []);
});
for (const [why, meta] of [['a 403 start', { startCalls: ['POST /api/run 403'], launched: 'x' }], ['no start call', { startCalls: [], launched: 'x' }], ['never launched', { startCalls: ['POST /api/run 200'] }]]) {
  test(`${why} fails the row`, async () => { spec.start = run(meta); assert.ok((await spec.expect()).length > 0); });
}
test('a failed journey row fails the row', async () => {
  spec.start = run({ startCalls: ['POST /api/run 200'], launched: 'x' }, [{ id: 'W09_launch', rag: 'FAIL', error: 'boom' }]);
  assert.match((await spec.expect())[0], /W09_launch:boom/);
});
test('the session read is the one the start created, never a fixed id', () => {
  assert.equal(sessionToRead({ session: '7' }, '1'), '7');
  assert.equal(sessionToRead({ calls: [] }, '1'), '');
  assert.equal(sessionToRead(null, '1'), '1');
});
test('a start that gave no session id fails the row', async () => {
  spec.start = run({ startCalls: ['POST /api/run 200'], launched: 'x' });
  assert.match((await spec.expect()).join(' '), /no session id/);
});
test('journey records the POST /api/run status the walk checks (meta.startCalls)', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../journey.mjs', import.meta.url), 'utf8'), /pathname === '\/api\/run'[^;]*startCalls/);
});
