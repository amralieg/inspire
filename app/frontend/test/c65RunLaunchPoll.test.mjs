import test from 'node:test';
import assert from 'node:assert/strict';
import { followLaunch, isStarting } from '../src/lib/launchPoll.js';
import { readFileSync } from 'node:fs';

test('a launch that answered 202 is followed until the run (or the refusal) arrives, with the wait told in words', async () => {
  const starting = { state: 'starting', launch_id: 'abc', message: 'still starting' };
  const asked = [];
  const notes = [];
  const answers = [starting, starting, { run_id: '501' }];
  const out = await followLaunch(starting, async (url) => { asked.push(url); return answers.shift(); }, { pollMs: 1, onWaiting: (m) => notes.push(m) });
  assert.deepEqual(out, { run_id: '501' });
  assert.deepEqual(asked, ['/api/run/launch/abc', '/api/run/launch/abc', '/api/run/launch/abc']);
  assert.equal(notes[0], 'still starting');
});

test('a normal launch answer is returned as it is, and a failed poll raises the refusal the launch had', async () => {
  assert.equal(isStarting({ run_id: '501' }), false);
  const run = { run_id: '501' };
  assert.equal(await followLaunch(run, async () => { throw new Error('no poll'); }, { pollMs: 1 }), run);
  await assert.rejects(followLaunch({ state: 'starting', launch_id: 'x' }, async () => { throw Object.assign(new Error('You cannot read 2 tables'), { status: 403 }); }, { pollMs: 1 }), /cannot read 2 tables/);
});

test('the launch button and Run again both follow a launch that is still starting, and no second request is sent', () => {
  const launchPage = readFileSync(new URL('../src/pages/LaunchPage.jsx', import.meta.url), 'utf8');
  const monitor = readFileSync(new URL('../src/pages/MonitorPage.jsx', import.meta.url), 'utf8');
  assert.match(launchPage, /followLaunch\(await apiFetch\('\/api\/run'/);
  assert.match(monitor, /followLaunch\(await apiFetch\(`\/api\/run\/\$\{actRunId\}\/again`/);
  assert.match(launchPage, /disabled=\{launching \|\|/, 'the button stays disabled while the launch runs');
});
