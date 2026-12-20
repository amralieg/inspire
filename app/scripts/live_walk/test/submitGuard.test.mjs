import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createGuard, guarded, targetOf } from '../submitGuard.mjs';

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
