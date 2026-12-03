// c32_wiz1 (REQ-606, REQ-608; RC7W-W1a-02/03/04/08, RC7W-W1b-05/06/07): the discovery wizard defects, tested on the pure code paths.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PATH_DISCOVER, PATH_MATCH, STEP, pillsOf, pillActiveId, scopePicksOnChoose, smallDomainsHint, stepsOf } from '../src/lib/startWizard.js';
import { WIZ_STAMP, clearWizardDraft, pickDraft, readWizardDraft, resumeStep, wizDraftKey, writeWizardDraft } from '../src/lib/wizardDraft.js';
import { planRuns, reviewDefaults, mergeDomains } from '../src/lib/runPlanner.js';
import { acceptTyped } from '../../shared/domainRules.mjs';

const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

test('RC7W-W1a-02: opening Choose catalogs ticks nothing (the whole-catalog null becomes none) and keeps an existing pick', () => {
  assert.deepEqual(scopePicksOnChoose(null), []);
  assert.deepEqual(scopePicksOnChoose(['prod']), ['prod']);
});

test('RC7W-W1a-03: the draft (step, inputs, picks) survives unmount and remount, per user, and Start over clears it', () => {
  const store = memory();
  const draft = { path: PATH_DISCOVER, businessName: 'Acme', dataChoice: 'choose', scopeCatalogs: ['prod'], chosen: ['prod.sales'], runPlan: { runs: [1] }, treeResult: { big: true } };
  const ann = wizDraftKey({ host: 'h.example', user: 'ann@x' });
  writeWizardDraft(ann, { stamp: WIZ_STAMP, spec: pickDraft(draft), step: 'data' }, store);
  const back = readWizardDraft(ann, WIZ_STAMP, store);
  assert.equal(back.step, 'data');
  assert.equal(back.spec.businessName, 'Acme');
  assert.deepEqual(back.spec.scopeCatalogs, ['prod']);
  assert.deepEqual(back.spec.chosen, ['prod.sales']);
  assert.equal(back.spec.runPlan, undefined, 'derived results are recomputed, not stored');
  assert.equal(readWizardDraft(wizDraftKey({ host: 'h.example', user: 'bob@x' }), WIZ_STAMP, store), null, 'another user sees nothing');
  clearWizardDraft(ann, store);
  assert.equal(readWizardDraft(ann, WIZ_STAMP, store), null);
});

test('RC7W-W1a-03: a draft past Classify resumes on Classify, where the later steps are rebuilt', () => {
  assert.equal(resumeStep('data'), 'data');
  assert.equal(resumeStep('review'), 'tree');
  assert.equal(resumeStep('nope'), 'start');
});

test('RC7W-W1a-04: the small-domain line is advisory ("You can merge"), never an order', () => {
  assert.equal(smallDomainsHint(['Product', 'Crypto'], 8), 'Product, Crypto have fewer than 8 tables. You can merge them into the closest domain, or continue as they are.');
  assert.equal(smallDomainsHint(['Crypto'], 8), 'Crypto has fewer than 8 tables. You can merge it into the closest domain, or continue as it is.');
});

test('RC7W-W1a-08: the step pills are the six REQ-606 steps (Match adds its use cases); the Filters step shows under Links', () => {
  assert.deepEqual(pillsOf(stepsOf(PATH_DISCOVER)).map((s) => s.label), ['Start', 'Data', 'Classify', 'Links', 'Domains', 'Review & start']);
  assert.equal(pillsOf(stepsOf(PATH_MATCH)).length, 7);
  assert.equal(pillActiveId(STEP.filters.id), 'links');
  assert.equal(pillActiveId('data'), 'data');
});

const dom = (name, n, signal) => ({ name, signal, tables: Array.from({ length: n }, (_, i) => `c.s.${name}_${i}`) });
const input = { domains: [dom('Sales', 12, 9), dom('Orders', 10, 8), dom('Product', 9, 7), dom('Crypto', 3, 6), dom('Booking', 2, 5)], hubs: [], links: [] };

test('RC7W-W1a-08: Review ticks the top 2 runs by business fit; small domains are merge suggestions, not runs', () => {
  const plan = reviewDefaults(planRuns(input));
  assert.deepEqual(plan.runs.map((r) => r.domain), ['Sales', 'Orders', 'Product']);
  assert.deepEqual(plan.runs.map((r) => r.selected), [true, true, false]);
  assert.deepEqual(plan.mergeOffers.map((o) => o.domain).sort(), ['Booking', 'Crypto']);
  assert.deepEqual(plan.runs.map((r) => r.order), [1, 2, 3]);
});

test('RC7W-W1a-08: Match plans keep every run ticked (the use cases the person brought)', () => {
  const plan = planRuns({ ...input, runType: 'Match', userUseCases: [{ ref: '1', text: 'a', tables: ['c.s.Sales_0'] }, { ref: '2', text: 'b', tables: ['c.s.Orders_0'] }, { ref: '3', text: 'c', tables: ['c.s.Product_0'] }] });
  assert.deepEqual(reviewDefaults(plan).runs.map((r) => r.selected), [true, true, true]);
});

test('RC7W-W1b-06: a typed plural name is accepted as the person\'s own; a real refusal (characters) still is one', () => {
  assert.deepEqual(acceptTyped('Customers', 'domain'), { ok: true, name: 'Customers' });
  assert.deepEqual(acceptTyped('Billing', 'domain'), { ok: true, name: 'Billing' });
  const bad = acceptTyped('Cust#omers', 'domain');
  assert.equal(bad.ok, false);
  assert.match(bad.problem, /letters and digits/);
  assert.equal(acceptTyped('  ', 'domain').ok, false);
});

test('RC7W-W1b-05: the Classify row name truncates with an ellipsis and a title tooltip', () => {
  const src = fs.readFileSync(new URL('../src/components/startWizard/ClassifyTreeStep.jsx', import.meta.url), 'utf8');
  assert.match(src, /className="min-w-0 max-w-full truncate font-medium text-text-primary" title=\{n\.fqn\}/);
});

test('RC7W-W1a-08: merging a small domain through the offer still works on the reviewed plan', () => {
  const merged = mergeDomains(input, 'Crypto', 'Sales');
  assert.equal(reviewDefaults(planRuns(merged)).runs.find((r) => r.domain === 'Sales').coreTables.length, 15);
});
