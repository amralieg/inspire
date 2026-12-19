// c32_wiz1 (REQ-606, REQ-608; RC7W-W1a-02/03/04/08, RC7W-W1b-05/06/07): the discovery wizard defects, tested on the pure code paths.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PATH_DISCOVER, PATH_MATCH, STEP, scopePicksOnChoose, smallDomainsHint, stepsOf } from '../src/lib/startWizard.js';
import { WIZ_STAMP, clearWizardDraft, pickDraft, readWizardDraft, resumeStep, wizDraftKey, writeWizardDraft } from '../src/lib/wizardDraft.js';
import * as planner from '../src/lib/runPlanner.js';
import * as wizard from '../src/lib/startWizard.js';
import { planRuns, mergeDomains } from '../src/lib/runPlanner.js';
import * as rules from '../../shared/domainRules.mjs';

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

// REQ-788 (Amr): the first page asks the business first. Source order of the wizard's Start step: Business Name, then currency, then the optional profile.
const firstPageOrder = (src) => ['aria-label="Business Name"', 'id="run-currency"', "'Load a saved profile (optional)'"].map((k) => src.indexOf(k));
test('REQ-788: step 1 puts Business Name first, then currency, then the optional profile', () => {
  const src = fs.readFileSync(new URL('../src/pages/LaunchPage.jsx', import.meta.url), 'utf8');
  const [biz, cur, prof] = firstPageOrder(src);
  assert.ok(biz > 0 && cur > biz && prof > cur, `order ${biz} ${cur} ${prof}`);
  assert.match(src, /autoFocus=\{wizMode\}/);
  assert.equal(stepsOf(PATH_DISCOVER)[0].id, 'start');
  assert.equal(stepsOf(PATH_DISCOVER)[0].heading, 'Your business');
  const [b, , p] = firstPageOrder("'Load a saved profile (optional)' aria-label=\"Business Name\" id=\"run-currency\"");
  assert.ok(p < b, 'a page listing the profile before the business must be seen as wrong order');
});

test('REQ-642: the step pills are the eight steps (REQ-789: Path is its own step; Filters has its own pill; Match adds its use cases)', () => {
  assert.equal(wizard.pillsOf, undefined);
  assert.deepEqual(stepsOf(PATH_DISCOVER).map((s) => s.label), ['Start', 'Path', 'Data', 'Classify', 'Links', 'Filters', 'Domains', 'Review & start']);
  assert.equal(stepsOf(PATH_MATCH).length, 9);
  const src = fs.readFileSync(new URL('../src/components/startWizard/StartWizard.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /pillsOf|pillActiveId/);
});

const dom = (name, n, signal) => ({ name, signal, tables: Array.from({ length: n }, (_, i) => `c.s.${name}_${i}`) });
const input = { domains: [dom('Sales', 12, 9), dom('Orders', 10, 8), dom('Product', 9, 7), dom('Crypto', 3, 6), dom('Booking', 2, 5)], hubs: [], links: [] };

test('REQ-648, REQ-830, C47-CUJ-A-A32: Review ticks every run by default (supersedes the REQ-587 top 2); a small domain stays a run with its merge offer', () => {
  assert.equal(planner.reviewDefaults, undefined);
  const plan = planRuns(input);
  assert.deepEqual(plan.runs.map((r) => r.domain), ['Sales', 'Orders', 'Product', 'Crypto', 'Booking']);
  assert.deepEqual(plan.runs.map((r) => r.selected), [true, true, true, true, true], 'every run ticked');
  assert.deepEqual(plan.mergeOffers.map((o) => o.domain).sort(), ['Booking', 'Crypto']);
});

test('REQ-587 G1 / T-587-UI-06: a plural domain name is refused with its rule, not accepted as typed', () => {
  assert.equal(rules.acceptTyped, undefined);
  assert.equal(rules.validateName('Customers', 'domain').valid, false);
  assert.equal(rules.validateName('Billing', 'subdomain').valid, false);
});

test('RC7W-W1b-05: the Classify row name truncates with an ellipsis and a title tooltip', () => {
  const src = fs.readFileSync(new URL('../src/components/startWizard/ClassifyTreeStep.jsx', import.meta.url), 'utf8');
  assert.match(src, /className="min-w-0 max-w-full truncate font-medium text-text-primary" title=\{n\.fqn\}/);
});

test('RC7W-W1a-08: merging a small domain through the offer still works on the reviewed plan', () => {
  const merged = mergeDomains(input, 'Crypto', 'Sales');
  assert.equal(planRuns(merged).runs.find((r) => r.domain === 'Sales').coreTables.length, 15);
});

test('T-587-UI-06: every refusal states a rule, never an empty line', () => {
  for (const [name, kind, user] of [['Billing Cycles', 'domain', false], ['Customers', 'domain', false], ['Billing', 'subdomain', false], ['', 'domain', false], ['a  b', 'domain', true]]) {
    const v = rules.validateName(name, kind, user);
    if (!v.valid) assert.ok(rules.problemText(v.problems[0], kind).length > 0, `${name}: ${v.problems}`);
  }
  assert.equal(rules.problemText('user_kept', 'domain'), rules.ruleText('domain'));
});
