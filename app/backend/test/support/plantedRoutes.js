// A row-named guard test proves it can fail: PLANT=<name> loads a temporary copy of a real module with one expression swapped, in the
// module's own folder so its relative requires resolve, and puts it in the require cache in place of the real one. Nothing is written to src
// beyond the temp file, which is removed at exit.
const fs = require('node:fs');
const path = require('node:path');

function plant(realPath, from, to) {
  const source = fs.readFileSync(realPath, 'utf8');
  if (!source.includes(from)) throw new Error(`plant: the real module no longer contains ${JSON.stringify(from)}`);
  const copy = path.join(path.dirname(realPath), `.planted-${process.pid}-${path.basename(realPath)}`);
  fs.writeFileSync(copy, source.replace(from, to));
  process.on('exit', () => fs.rmSync(copy, { force: true }));
  const mod = require(copy);
  require.cache[require.resolve(realPath)] = require.cache[copy];
  return mod;
}

// Runs this test file again with PLANT=1 and reports whether the planted run failed.
function plantedRunFails(testFile) {
  const { spawnSync } = require('node:child_process');
  const { NODE_TEST_CONTEXT: _context, ...env } = process.env; // a nested run must report on its own, not as a subtest of this one
  const got = spawnSync(process.execPath, ['--test', testFile], { env: { ...env, PLANT: '1' }, encoding: 'utf8' });
  return { failed: got.status !== 0, output: `${got.stdout}${got.stderr}` };
}

module.exports = { plant, plantedRunFails };
