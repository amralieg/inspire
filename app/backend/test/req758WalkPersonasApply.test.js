const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.resolve(__dirname, '..', '..', 'scripts', 'create_walk_personas.sh');
const ARGS = ['--profile', 'p', '--prefix', 'walk', '--catalog', 'c', '--schema', 's', '--warehouse', 'w'];

function withStub(run) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r758-'));
  const log = path.join(dir, 'calls.log');
  fs.writeFileSync(path.join(dir, 'databricks'), `#!/usr/bin/env bash
echo "$*" >> "${log}"
case "$*" in
  *"service-principals list"*) echo '[]';;
  *"service-principals create"*) n=$(echo "$*" | sed -E 's/.*--display-name ([^ ]+).*/\\1/'); echo "{\\"applicationId\\":\\"app-$n\\"}";;
esac
`, { mode: 0o755 });
  try { return run(dir, log); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

test('REQ-758: the dry run prints the create command for each of the four service principals and runs none of them', () => {
  const out = withStub((dir, log) => {
    const r = spawnSync('bash', [SCRIPT, ...ARGS], { encoding: 'utf8', env: { ...process.env, PATH: `${dir}:${process.env.PATH}` } });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(fs.existsSync(log), false, 'a dry run calls no databricks command');
    return r.stdout;
  });
  for (const p of ['installer', 'runner', 'creator', 'viewer']) {
    assert.match(out, new RegExp(`databricks --profile p service-principals create --display-name walk-${p}`));
  }
  assert.match(out, /grants update catalog c --json .*"add":\["USE CATALOG","CREATE SCHEMA"\]/);
  assert.match(out, /grants update schema c\.s --json .*"add":\["USE SCHEMA","SELECT","MODIFY","CREATE TABLE"\]/);
  assert.match(out, /warehouses update-permissions w .*CAN_USE/);
});

test('REQ-758: --apply creates the four service principals and grants each only its own privileges', () => {
  const calls = withStub((dir, log) => {
    const r = spawnSync('bash', [SCRIPT, ...ARGS, '--apply'], { encoding: 'utf8', env: { ...process.env, PATH: `${dir}:${process.env.PATH}` } });
    assert.equal(r.status, 0, r.stderr);
    return fs.readFileSync(log, 'utf8');
  });
  for (const p of ['installer', 'runner', 'creator', 'viewer']) assert.match(calls, new RegExp(`service-principals create --display-name walk-${p}`));
  assert.match(calls, /grants update catalog c --json .*"principal":"app-walk-installer".*CREATE SCHEMA/);
  assert.match(calls, /grants update schema c\.s --json .*"principal":"app-walk-viewer","add":\["USE SCHEMA","SELECT"\]/);
  assert.doesNotMatch(calls, /"principal":"app-walk-viewer"[^\n]*(MODIFY|CREATE)/);
  assert.doesNotMatch(calls, /warehouses update-permissions w .*app-walk-viewer/);
});
