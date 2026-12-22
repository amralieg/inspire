import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const srcPath = path.join(root, 'src/components/startWizard/CatalogGrid.jsx');
const load = async (source) => {
  const dir = mkdtempSync(path.join(root, 'node_modules', '.r1443-'));
  const copy = path.join(root, 'src/components/startWizard', `.r1443-${path.basename(dir)}.jsx`);
  writeFileSync(copy, source);
  try {
    await build({ entryPoints: [copy], bundle: true, platform: 'node', format: 'cjs', outfile: path.join(dir, 'b.cjs'), logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.js': 'jsx' }, packages: 'external' });
  } finally { rmSync(copy, { force: true }); }
  return createRequire(import.meta.url)(path.join(dir, 'b.cjs'));
};
const real = readFileSync(srcPath, 'utf8');
const refused = { readable: false, owner: 'Dana Data', inspire_readable: true };
const readable = { readable: true, inspire_readable: true };

function contract(rowOf) {
  const bad = rowOf('TABLE', 'a.b.vault', 'vault', refused);
  assert.equal(bad.accessible, false, 'a table the person cannot read is never Accessible');
  assert.equal(bad.state, 'person');
  assert.deepEqual(bad.need, ['person'], 'only the person is asked when the App already reads it');
  const ok = rowOf('TABLE', 'a.b.items', 'items', readable);
  assert.equal(ok.accessible, true, 'a readable table stays Accessible');
}

test('REQ-1443 must-keep: the real rowOf never marks an unreadable table Accessible and keeps readable ones', async () => {
  contract((await load(real)).rowOf);
});

test('REQ-1443 must-fail: a rowOf copy that lets the App probe override the person is caught', async () => {
  const planted = real.replace('const app = person ? appRead : false;', 'const app = appRead;');
  assert.notEqual(planted, real);
  await assert.rejects(async () => contract((await load(planted)).rowOf));
});
