import test from 'node:test'; import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const here = (n) => new URL(`../${n}`, import.meta.url).pathname;
const PROBE = `import { spawnSync } from 'node:child_process';
for (const [n, code] of Object.entries(JSON.parse(process.env.PROGRAMS))) {
  try { console.log(n, 'RAN', spawnSync('python3', ['-I', '-c', code, process.argv[2]], { encoding: 'utf8' }).status); } catch (e) { console.log(n, 'REFUSED', e.message.slice(0, 60)); }
}`;
test('REQ-1601: the walk guard lets walkbatch4 run its pdf and zip readers', () => {
  const L = readFileSync(here('walkbatch4.mjs'), 'utf8').split('\n');
  const programs = {
    pdf: (0, eval)(L.find((l) => l.startsWith('  const code = ')).match(/const code = (.*);$/)[1]),
    zip: (0, eval)(L.find((l) => l.startsWith('export const zipText')).match(/'-I', '-c', ('(?:[^'\\]|\\.)*')/)[1]),
  };
  const dir = mkdtempSync(join(tmpdir(), 'wsp-')); const probe = join(dir, 'probe.mjs'); const file = join(dir, 'a.bin');
  writeFileSync(probe, PROBE); writeFileSync(file, 'x');
  const r = spawnSync(process.execPath, ['--import', here('walkSql.mjs'), probe, file], { encoding: 'utf8', env: { ...process.env, PROGRAMS: JSON.stringify(programs), WALK_HOST: 'http://127.0.0.1:9', WALK_TOKEN: 't' } });
  assert.match(r.stdout, /pdf RAN/, r.stdout + r.stderr);
  assert.match(r.stdout, /zip RAN/, r.stdout + r.stderr);
});
test('REQ-067: the walk guard lets the money walk run the App money rule helper', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wsp-')); const probe = join(dir, 'probe.mjs');
  writeFileSync(probe, `import { moneySql } from ${JSON.stringify(here('moneyParity.mjs'))}; console.log(moneySql({ table: 'c.s.t', amount: 'a', date: 'd', anchor: '2025-12-17' }));`);
  const r = spawnSync(process.execPath, ['--import', here('walkSql.mjs'), probe], { encoding: 'utf8', env: { ...process.env, WALK_HOST: 'http://127.0.0.1:9', WALK_TOKEN: 't' } });
  assert.match(r.stdout, /DATE '2025-12-17'/, r.stdout + r.stderr);
});
test('REQ-067: the walk guard lets the money walk run the App KPI query helper', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wsp-')); const probe = join(dir, 'probe.mjs');
  writeFileSync(probe, `import { kpiSql } from ${JSON.stringify(here('moneyParity.mjs'))}; console.log(kpiSql({ datasets: [{ name: 'd', sql: 'SELECT * FROM c.s.t' }], filters: [], kpis: [{ id: 'k', dataset: 'd', expression: 'SUM(a)', format: 'number' }] }, 'k'));`);
  const r = spawnSync(process.execPath, ['--import', here('walkSql.mjs'), probe], { encoding: 'utf8', env: { ...process.env, WALK_HOST: 'http://127.0.0.1:9', WALK_TOKEN: 't' } });
  assert.match(r.stdout, /SUM\(a\) AS value FROM \(SELECT \* FROM c\.s\.t\)/, r.stdout + r.stderr);
});
