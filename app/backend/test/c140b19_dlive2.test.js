const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const LIB = path.join(__dirname, '..', 'lib');
const row = (v, extra) => ({ spec_version: v, app_name: `app-v${v}`, app_url: `https://v${v}.example.test`, status: 'building_outputs', ...extra });

function problems(I) {
  const found = [];
  const first = I.liveAppOf([row(1)]);
  if (!first || first.name !== 'app-v1') found.push('no-finished-build-shows-no-app');
  if (I.liveAppOf([row(1, { app_name: '' })]) !== null) found.push('nameless-newest-shown');
  const live = I.liveAppOf([row(1, { status: 'ready' }), row(2)]);
  if (!live || live.name !== 'app-v1') found.push('finished-build-not-live-over-running');
  return found;
}

function mutant(from, to) {
  const source = fs.readFileSync(path.join(LIB, 'inspireImplement.js'), 'utf8');
  assert.ok(source.includes(from));
  const copy = path.join(LIB, `.c140b19_dlive2_${process.pid}.js`);
  fs.writeFileSync(copy, source.replace(from, to));
  try { return require(copy); } finally { fs.unlinkSync(copy); delete require.cache[copy]; }
}

test('D-LIVE2 must-keep: with no finished build the newest build App is shown, and a finished build still wins', () => {
  assert.deepEqual(problems(require('../lib/inspireImplement')), []);
});

test('D-LIVE2 must-fail: a liveAppOf without the newest-build fallback, or one that shows it over a finished build, is caught', () => {
  const none = problems(mutant("previousBuilt(rows) || (rows[0] && str(rows[0].app_name) ? rows[0] : null)", 'previousBuilt(rows)'));
  assert.ok(none.includes('no-finished-build-shows-no-app'), none.join(','));
  const always = problems(mutant("previousBuilt(rows) || (rows[0] && str(rows[0].app_name) ? rows[0] : null)", 'rows[0]'));
  assert.ok(always.includes('finished-build-not-live-over-running'), always.join(','));
});
