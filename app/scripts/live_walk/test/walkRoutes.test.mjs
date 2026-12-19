// REQ-575: a walker route must be a hash the app resolves; /#/choose is not one (the page's hash is #/start) and lands on the landing page.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hashLink, START_PAGE } from '../../../frontend/src/lib/runPages.js';
const dir = fileURLToPath(new URL('..', import.meta.url));
for (const f of readdirSync(dir).filter((n) => /^walk.*\.mjs$/.test(n))) {
  test(`${f}: a static hash route resolves to an app page`, async () => {
    // A walk without an exported spec is a script: importing it would run it (REQ-1471), and it has no route to check.
    if (!/^export const spec\b/m.test(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'))) return;
    const { spec } = await import(`../${f}`).catch((e) => { if (e.code === 'ERR_MODULE_NOT_FOUND') return {}; throw e; });
    if (!spec || typeof spec.route !== 'function') return;
    if (spec.staleLink) { // a page that no longer exists is linked on purpose; the flag only holds while the hash really does not resolve
      const stale = spec.route({ session: '123' }); assert.equal(hashLink(stale.slice(stale.indexOf('#'))), null, `${f}: staleLink is set but ${stale} resolves`); return;
    }
    const route = spec.route({ session: '123' });
    const hash = route.includes('#') ? route.slice(route.indexOf('#')) : '';
    if (!hash || /[?]/.test(hash)) return;
    assert.ok(hashLink(hash), `route ${route} is not a hash the app resolves`);
  });
}
test('REQ-575: the run-card walker opens the start page (runs list)', async () => {
  const { spec } = await import('../walk575.mjs');
  assert.equal(hashLink(spec.route({ session: '123' }))?.page ?? hashLink(spec.route({ session: '123' }).slice(1))?.page, START_PAGE);
});
test('REQ-575: the run-card walker never counts the Demo row as a run card, and does not compare the capped list to the filtered one', async () => {
  const { RUN_CARD } = await import('../walk575.mjs');
  const { readFileSync } = await import('node:fs');
  assert.match(RUN_CARD, /not\(\[data-run="demo"\]\)/);
  const src = readFileSync(new URL('../walk575.mjs', import.meta.url), 'utf8');
  assert.ok(!/locator\('\[data-run\]'\)/.test(src), 'a bare [data-run] locator matches the Demo row');
  assert.ok(!/afterChip <= a\.before/.test(src), 'the unfiltered list is capped at 5; a filter lists all matches');
});
test('REQ-353: the Data groups walker opens the Build page of the use case (#/build/<session>/<uc>); #/implement is no app route and lands on #/home', async () => {
  const { spec } = await import('../walk353.mjs');
  const route = spec.route({ session: '123', uc: 'AI001UC001' });
  const link = hashLink(route.slice(route.indexOf('#')));
  assert.ok(link, `route ${route} is not a hash the app resolves`);
  assert.equal(link.sessionId, '123');
  assert.equal(link.useCaseId, 'AI001UC001');
});
test('REQ-353: the Data groups walker opens the wizard from the Build page before looking for the step', async () => {
  const { spec } = await import('../walk353.mjs');
  const src = spec.steps.toString();
  assert.match(src, /Start Use Case MVP with Genie/);
  assert.ok(src.indexOf('Start Use Case MVP with Genie') < src.indexOf('data-scope-part=grouping'), 'the wizard must be opened first');
});
test('REQ-353: the Data groups walker names the technique rule when the step is hidden, and the walked technique is a groups technique', async () => {
  const src = readFileSync(new URL('../walk353.mjs', import.meta.url), 'utf8');
  assert.match(src, /technique_records "groups"/);
  const kinds = JSON.parse(readFileSync(new URL('../../../agent/agent/app_shell/kinds.json', import.meta.url), 'utf8'));
  assert.equal(kinds.technique_records['Anomaly Detection'], 'groups');
  assert.notEqual(kinds.technique_records['Regression Analysis'], 'groups');
});
test('REQ-353: the Data groups walker picks the Advanced build on the How step; Standard has no Data groups step', async () => {
  const { spec } = await import('../walk353.mjs');
  const src = spec.steps.toString();
  assert.match(src, /data-build-choice="advanced"/);
  assert.ok(src.indexOf('data-build-choice="advanced"') < src.indexOf('data-scope-part=grouping'), 'Advanced must be chosen before the step is looked for');
});

// REQ-1471: the loop above imports every walk, so no walk may end the process when it is only imported (walk616_own exited 2 without --catalog).
test('importing a walk script never ends the process, even with no --catalog or App URL', async () => {
  const { spawnSync } = await import('node:child_process');
  const walk = fileURLToPath(new URL('../walk616_own.mjs', import.meta.url));
  const env = { ...process.env }; delete env.WALK_CATALOG;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', `await import(${JSON.stringify(walk)}); console.log('imported');`], { env, encoding: 'utf8', timeout: 20000 });
  assert.equal(r.status, 0, `the import ended the process with ${r.status}: ${(r.stderr || '').slice(0, 200)}`);
  assert.match(r.stdout, /imported/);
});

test('REQ-485: no walker opens #/results/<session>; the app resolves a run on #/review/<session> and #/results lands on #/home with no rows', async () => {
  const { hashLink: link } = await import('../../../frontend/src/lib/runPages.js');
  assert.equal(link('#/results/123'), null);
  assert.equal(link('#/review/123')?.sessionId, '123');
  const bad = readdirSync(dir).filter((n) => /^walk.*\.mjs$/.test(n)).filter((n) => /goto\([^)]*#\/results\/\$\{/.test(readFileSync(new URL(`../${n}`, import.meta.url), 'utf8')));
  assert.deepEqual(bad, []);
});
