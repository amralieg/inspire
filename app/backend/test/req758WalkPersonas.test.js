// REQ-758: one script creates the least-privilege test service principals for the 4-persona walk.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.resolve(__dirname, '..', '..', 'scripts', 'create_walk_personas.sh');
const plan = () => spawnSync('bash', [SCRIPT, '--profile', 'p', '--prefix', 'walk', '--catalog', 'c', '--schema', 's', '--warehouse', 'w'], { encoding: 'utf8' });

test('script exists and the default run only prints the plan', () => {
  assert.ok(fs.existsSync(SCRIPT), 'scripts/create_walk_personas.sh missing');
  const r = plan();
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /DRY RUN/);
});

test('plan names the four personas', () => {
  const out = plan().stdout;
  for (const p of ['installer', 'runner', 'creator', 'viewer']) assert.match(out, new RegExp(`walk-${p}`));
});

test('plan is least privilege: no admin, no ALL PRIVILEGES, no metastore grant', () => {
  const out = plan().stdout;
  assert.doesNotMatch(out, /ALL PRIVILEGES|CAN_MANAGE_ALL|metastore|account.?admin|\badmins\b/i);
  assert.match(out, /USE CATALOG/);
});
