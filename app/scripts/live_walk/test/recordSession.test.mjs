import test from 'node:test'; import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readFileSync as read } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { recordSession } from '../recordSession.mjs';
test('REQ-1560: a walk appends each session id it starts to $WALK_SESSION_FILE, and writes nothing when unset or empty', () => {
  const f = join(mkdtempSync(join(tmpdir(), 'ws-')), 'session_ids.txt');
  assert.equal(recordSession('s1', f), true); assert.equal(recordSession(42, f), true);
  assert.equal(recordSession('', f), false); assert.equal(recordSession('s3', ''), false);
  assert.equal(readFileSync(f, 'utf8'), 's1\n42\n');
  const old = process.env.WALK_SESSION_FILE; process.env.WALK_SESSION_FILE = f;
  try { assert.equal(recordSession('s4'), true); } finally { old === undefined ? delete process.env.WALK_SESSION_FILE : (process.env.WALK_SESSION_FILE = old); }
  assert.equal(read(f, 'utf8'), 's1\n42\ns4\n');
});
test('REQ-1560: the walks that start a Discover or Match record the session id', () => {
  for (const w of ['lifecycle.mjs', 'walk579.mjs', 'walk1396a.mjs']) assert.match(readFileSync(new URL(`../${w}`, import.meta.url), 'utf8'), /recordSession\(/, w);
});
