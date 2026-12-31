// REQ-575: a walker route must be a hash the app resolves; /#/choose is not one (the page's hash is #/start) and lands on the landing page.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hashLink, START_PAGE } from '../../../frontend/src/lib/runPages.js';
const dir = fileURLToPath(new URL('..', import.meta.url));
// REQ-1530: importing a walker runs it (a standalone script launches a browser or process.exit()s the test process), so only the modules that
// export a spec are imported; a walker without one has no route to check
const EXPORTS_SPEC = /export\s+(const|let|var)\s+spec\b|export\s*\{[^}]*\bspec\b/;
const routeWalkers = readdirSync(dir).filter((n) => /^walk.*\.mjs$/.test(n)).filter((n) => EXPORTS_SPEC.test(readFileSync(new URL(`../${n}`, import.meta.url), 'utf8')));
test('REQ-1530: only walkers that export a spec are imported, a standalone script (walk616_own) is never run by this test', () => {
  assert.ok(routeWalkers.length > 100, `${routeWalkers.length} walkers export a spec`);
  assert.ok(!routeWalkers.includes('walk616_own.mjs'));
  assert.ok(routeWalkers.includes('walk575.mjs'));
});
// walk350 opens the retired #/home/agent link on purpose, to prove the app redirects it to Work (REQ-350)
const DEAD_DEEP_LINK = new Set(['walk350.mjs']);
for (const f of routeWalkers) {
  test(`${f}: a static hash route resolves to an app page`, async () => {
    const { spec } = await import(`../${f}`).catch((e) => { if (e.code === 'ERR_MODULE_NOT_FOUND') return {}; throw e; });
    if (!spec || typeof spec.route !== 'function') return;
    const route = spec.route({ session: '123' });
    const hash = route.includes('#') ? route.slice(route.indexOf('#')) : '';
    if (!hash || /[?]/.test(hash) || DEAD_DEEP_LINK.has(f)) return;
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
test('REQ-263: walk263 finds the MVP wizard by the mixed-case title the DOM holds (hasText ignores CSS uppercase)', () => {
  const src = readFileSync(new URL('../walk263.mjs', import.meta.url), 'utf8');
  const m = src.match(/filter\(\{ hasText: (\/[^/]+\/)([a-z]*) \}\)/);
  assert.ok(m, 'walk263 must filter the dialog by hasText');
  const re = new RegExp(m[1].slice(1, -1), m[2]);
  assert.ok(re.test('Start Use Case MVP with Genie: Spot Regional Customer Concentration'), 'dialog locator must match the DOM title case');
});
test('REQ-485: no walker opens #/results/<session>; the app resolves a run on #/review/<session> and #/results lands on #/home with no rows', async () => {
  const { hashLink: link } = await import('../../../frontend/src/lib/runPages.js');
  assert.equal(link('#/results/123'), null);
  assert.equal(link('#/review/123')?.sessionId, '123');
  const bad = readdirSync(dir).filter((n) => /^walk.*\.mjs$/.test(n)).filter((n) => /goto\([^)]*#\/results\/\$\{/.test(readFileSync(new URL(`../${n}`, import.meta.url), 'utf8')));
  assert.deepEqual(bad, []);
});
