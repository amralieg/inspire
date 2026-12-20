import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
const TMP = mkdtempSync(join(tmpdir(), 'guard-'));
process.env.WALK_LEAK_LEDGER = join(TMP, 'leaks.jsonl');  // never the real per-user ledger
const { createGuard, guarded, targetOf, retryLedger } = await import('../submitGuard.mjs');

const T = (n) => ({ session_id: 's' + n, use_case_id: 'u' + n, inspire_database: 'c.s', warehouse_id: 'w' });
const quiet = () => {};

test('a walk that fails after implement still uninstalls', async () => {
  const gone = [];
  const g = createGuard({ uninstall: async (t) => { gone.push(t.use_case_id); }, log: quiet });
  g.note(T(1));
  await assert.rejects(guarded(g, async () => { throw new Error('step failed'); }), /step failed/);
  assert.deepEqual(gone, ['u1']);
  assert.equal(g.pending.size, 0);
});

test('a failed uninstall is kept pending and does not mask the walk error', async () => {
  const g = createGuard({ uninstall: async () => { throw new Error('down'); }, log: quiet });
  g.note(T(1));
  await assert.rejects(guarded(g, async () => { throw new Error('boom'); }), /boom/);
  assert.equal(g.pending.size, 1);
});

test('a second signal during the sweep does not abort it', async () => {
  const proc = new EventEmitter(); const gone = []; const exits = [];
  const g = createGuard({ uninstall: async (t) => { await new Promise((r) => setTimeout(r, 20)); gone.push(t.use_case_id); }, log: quiet, exit: (c) => exits.push(c), proc }).install();
  g.note(T(1)); g.note(T(2)); g.note(T(3));
  proc.emit('SIGTERM'); proc.emit('SIGTERM'); proc.emit('SIGINT');
  await new Promise((r) => setTimeout(r, 200));
  assert.deepEqual(gone.sort(), ['u1', 'u2', 'u3']);
  assert.ok(exits.length >= 1 && exits[0] === 143);
});

test('target parsing: query and body, and an uninstall submit is not recorded', () => {
  const a = targetOf('/api/inspire/implement/submit?session_id=s&use_case_id=u&inspire_database=d&warehouse_id=w', '{}');
  assert.equal(a.target.use_case_id, 'u');
  const b = targetOf('/api/inspire/implement/submit', JSON.stringify({ session_id: 's', inspire_database: 'd', warehouse_id: 'w', spec: { use_case_id: 'u9' } }));
  assert.deepEqual([b.target.session_id, b.target.use_case_id], ['s', 'u9']);
  const g = createGuard({ uninstall: async () => {}, log: quiet });
  g.noteRequest('/api/inspire/implement/submit?session_id=s&use_case_id=u', JSON.stringify({ spec: { uninstall: true } }));
  assert.equal(g.pending.size, 0);
  g.noteRequest('/api/inspire/implement/submit?session_id=s&use_case_id=u', '{}');
  assert.equal(g.pending.size, 1);
});

// REQ-1534 review c124f5b: a refused submit is never recorded; a failed uninstall is recorded for a retry and fails the walk.
test('only a 2xx submit answer is recorded (fetch answer and a page response)', () => {
  const g = createGuard({ uninstall: async () => {}, log: quiet });
  g.noteAnswer(T(1), { ok: false, status: 403 }); g.noteAnswer(T(2), { ok: false, status: 409 });
  assert.equal(g.pending.size, 0);
  g.noteAnswer(T(3), { ok: true, status: 200 });
  assert.equal(g.pending.size, 1);
  const page = new EventEmitter(); g.watchPage(page);
  const resp = (status, uc) => ({ ok: () => status >= 200 && status < 300, request: () => ({ method: () => 'POST', url: () => `/api/inspire/implement/submit?session_id=s&use_case_id=${uc}`, postData: () => '{}' }) });
  page.emit('response', resp(403, 'a')); page.emit('response', resp(409, 'b'));
  assert.equal(g.pending.size, 1);
  page.emit('response', resp(200, 'c'));
  assert.equal(g.pending.size, 2);
});

test('a failed uninstall goes to the leak ledger once, makes the exit code non-zero, and --retry clears it', async () => {
  const ledger = join(TMP, 'one.jsonl');
  const g = createGuard({ uninstall: async () => { throw new Error('down'); }, log: quiet, ledger });
  g.note(T(1));
  assert.equal(g.exitCode(0), 0);
  await guarded(g, async () => 0); await g.runAll();
  assert.equal(readFileSync(ledger, 'utf8').trim().split('\n').length, 1);
  assert.equal(JSON.parse(readFileSync(ledger, 'utf8')).use_case_id, 'u1');
  assert.equal(g.exitCode(0), 1); assert.equal(g.exitCode(2), 2);
  const gone = [];
  assert.deepEqual(await retryLedger(ledger, async (t) => { gone.push(t.use_case_id); }, quiet), []);
  assert.deepEqual(gone, ['u1']); assert.equal(readFileSync(ledger, 'utf8'), '');
});

// drives walk1469.mjs against a local fake App: records every uninstall call.
async function walk1469(submitStatus, buildStatus, extra = [], ledger = '') {
  const calls = []; let gone = false;
  const srv = createServer((req, res) => {
    calls.push(`${req.method} ${req.url.split('?')[0]}`);
    const send = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
    if (req.url.includes('/implement/submit')) return send(submitStatus, submitStatus < 300 ? { status: 'accepted' } : { detail: 'another build owns this session' });
    if (req.url.includes('/uninstall-one')) gone = true;
    if (req.url.includes('/implement/status')) return send(200, { status: gone ? 'uninstalled' : buildStatus, latest: { status: gone ? 'uninstalled' : buildStatus }, spec_version: 1 });
    return send(200, {});
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const out = mkdtempSync(join(TMP, 'out-'));
  const here = dirname(fileURLToPath(import.meta.url));
  const child = spawn(process.execPath, [join(here, '..', 'walk1469.mjs'), '--out', out, '--session', 's1', '--uc', 'u1', '--database', 'c.s', '--warehouse', 'w', ...extra],
    { env: { ...process.env, WALK_APP: `http://127.0.0.1:${srv.address().port}`, WALK_TOKEN: 't', WALK_LEAK_LEDGER: ledger || join(out, 'leaks.jsonl') }, stdio: 'ignore' });
  const code = await new Promise((r) => child.on('exit', r));
  srv.close();
  return { code, calls };
}

test('walk1469: a refused submit (403, 409) never uninstalls the version another run built', async () => {
  for (const st of [403, 409]) {
    const r = await walk1469(st, 'ready');
    assert.equal(r.code, 1);
    assert.deepEqual(r.calls.filter((c) => !/submit|status/.test(c)), [], `submit ${st} must call nothing else: ${r.calls}`);
  }
});

test('walk1469: WAITING (exit 2) keeps the still-running build for the --read-only follow-up', async () => {
  const r = await walk1469(200, 'running', ['--max-min', '0.001']);
  assert.equal(r.code, 2);
  assert.deepEqual(r.calls.filter((c) => !/submit|status/.test(c)), [], `nothing is uninstalled: ${r.calls}`);
});

test('walk1469 --read-only on a session no WAITING run handed off posts NO uninstall (REQ-1534)', async () => {
  const ledger = join(mkdtempSync(join(TMP, 'led-')), 'l.jsonl');
  const r = await walk1469(200, 'ready', ['--read-only'], ledger);
  assert.deepEqual(r.calls.filter((c) => /uninstall/.test(c)), [], `another run's version is never uninstalled: ${r.calls}`);
});

test('walk1469: a session handed off by a WAITING run is uninstalled by the --read-only follow-up and removed from the ledger (REQ-1534)', async () => {
  const ledger = join(mkdtempSync(join(TMP, 'led-')), 'l.jsonl');
  const w = await walk1469(200, 'running', ['--max-min', '0.001'], ledger);
  assert.equal(w.code, 2);
  const rows = readFileSync(ledger, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.deepEqual(rows.map((x) => [x.kind, x.session_id, x.use_case_id]), [['handoff', 's1', 'u1']]);
  const r = await walk1469(200, 'ready', ['--read-only'], ledger);
  assert.equal(r.calls.filter((c) => /uninstall-one/.test(c)).length, 1, `${r.calls}`);
  assert.equal(readFileSync(ledger, 'utf8').trim(), '');
});

test('--retry never uninstalls a handoff row (that build is still running)', async () => {
  const ledger = join(TMP, 'mix.jsonl');
  writeFileSync(ledger, JSON.stringify({ ...T(1), kind: 'handoff' }) + '\n' + JSON.stringify(T(2)) + '\n');
  const gone = [];
  assert.deepEqual(await retryLedger(ledger, async (t) => { gone.push(t.use_case_id); }, quiet), []);
  assert.deepEqual(gone, ['u2']);
  assert.equal(JSON.parse(readFileSync(ledger, 'utf8')).kind, 'handoff');
});
