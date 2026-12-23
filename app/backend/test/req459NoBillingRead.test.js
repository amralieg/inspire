const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { sourceFiles } = require('./support/sourceFiles');

const ROOT = path.resolve(__dirname, '..', '..');
const BILLING = /system\s*\.\s*billing|billing\.usage|billing_usage|`?system`?\.`?billing`?/i;
const SHIPPED = ['.js', '.jsx', '.mjs', '.py', '.ipynb', '.txt', '.yml', '.yaml', '.sql', '.json', '.sh'];
const SKIP = ['test', 'tests', 'fixtures', 'docs', '.claude', 'dist', 'build', '__pycache__'];

function billingHits(files) {
  return files.filter((file) => BILLING.test(fs.readFileSync(file, 'utf8')));
}

test('REQ-459 no shipped source reads system.billing or asks the installer for a billing grant', () => {
  const files = sourceFiles(ROOT, { ext: SHIPPED, skip: SKIP });
  assert.ok(files.length > 100, `the scan must cover the shipped tree, saw ${files.length} files`);
  assert.ok(files.some((f) => f.endsWith(path.join('installer', 'inspire_setup.py'))), 'the installer is scanned');
  assert.deepEqual(billingHits(files).map((f) => path.relative(ROOT, f)), []);
});

test('REQ-459 the guard fails when a billing read comes back', () => {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'req459-'));
  const bad = path.join(dir, 'reader.py');
  const grant = path.join(dir, 'grant.sql');
  fs.writeFileSync(bad, 'spark.sql("SELECT usage_quantity FROM system.billing.usage")\n');
  fs.writeFileSync(grant, 'GRANT SELECT ON SCHEMA `system`.`billing` TO `sp`\n');
  assert.deepEqual(billingHits([bad, grant]), [bad, grant]);
  fs.rmSync(dir, { recursive: true });
});
