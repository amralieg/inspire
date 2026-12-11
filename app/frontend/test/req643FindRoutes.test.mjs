// REQ-643: Let Inspire find suitable data. Route-table check: every /api path the find path asks for (the wizard steps, the plan client, the run-plan
// launch) is a route the backend registers, so no step can call a path the server does not have. Pure source scan; no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROUTES } from '../src/lib/startWizard.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(HERE, '..', 'src');
const BACKEND = path.join(HERE, '..', '..', 'backend');
const read = (p) => fs.readFileSync(p, 'utf8');
const filesOf = (dir, ext) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? [] : e.name.endsWith(ext) ? [path.join(dir, e.name)] : []));

const FRONT = [...filesOf(path.join(SRC, 'components', 'startWizard'), '.jsx'),
  ...['wizPlanClient.js', 'runPlanClient.js', 'runPlans.js', 'runPlanner.js', 'domainsAsk.js', 'assignUseCases.js', 'classifyTree.js'].map((f) => path.join(SRC, 'lib', f))].filter((f) => fs.existsSync(f));
const asked = () => {
  const out = new Set(Object.values(ROUTES));
  for (const f of FRONT) {
    const text = read(f);
    for (const m of text.matchAll(/['"`](\/api\/[A-Za-z0-9/_-]*)/g)) out.add(m[1]);
    const base = text.match(/const BASE = '([^']+)'/); // runPlanClient.js asks `${BASE}/launch`
    if (base) for (const m of text.matchAll(/\$\{BASE\}(\/[A-Za-z0-9_-]+)/g)) out.add(base[1] + m[1]);
  }
  return [...out];
};
const registered = () => {
  const paths = [];
  for (const f of [...filesOf(BACKEND, '.js'), ...filesOf(path.join(BACKEND, 'lib'), '.js')]) {
    for (const m of read(f).matchAll(/\.(?:get|post|put|patch|delete)\(\s*['"`](\/api\/[^'"`]*)['"`]/g)) paths.push(m[1]);
  }
  return paths;
};

test('REQ-643: every /api path the find path asks for is a real backend route', () => {
  const routes = registered();
  const got = asked();
  assert.ok(got.length >= 8, `the scan found the paths the wizard asks for (${got.length})`);
  for (const want of ['/api/inspire/scope/counts', '/api/inspire/scope/classify', '/api/relationships', '/api/inspire/domains/propose', '/api/inspire/runplans/launch', ROUTES.planSort, ROUTES.planStart, ROUTES.planAdvance]) {
    assert.ok(got.includes(want), `the scan sees ${want}`);
  }
  const missing = got.filter((p) => !routes.some((r) => r === p || (p.endsWith('/') && r.startsWith(p)) || r.replace(/\/:[^/]+/g, '') === p.replace(/\/$/, '')));
  assert.deepEqual(missing, [], `paths with no backend route: ${missing}`);
});

test('REQ-643: the plan client posts to routes the backend registers as POST (a GET-only route would 404 the find path)', () => {
  const postPaths = [];
  for (const f of [...filesOf(BACKEND, '.js'), ...filesOf(path.join(BACKEND, 'lib'), '.js')]) {
    for (const m of read(f).matchAll(/\.post\(\s*['"`](\/api\/[^'"`]*)['"`]/g)) postPaths.push(m[1]);
  }
  assert.match(read(path.join(SRC, 'lib', 'wizPlanClient.js')), /post\(auth\)\(ROUTES\.planSort/);
  for (const want of [ROUTES.planSort, ROUTES.planStart, ROUTES.planAdvance]) {
    assert.ok(postPaths.includes(want), `${want} is a registered POST route`);
  }
});
