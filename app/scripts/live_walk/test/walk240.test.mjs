import test from 'node:test'; import assert from 'node:assert/strict';
import { applyExpected } from '../rowwalk.mjs'; import { dryRunSuite, launch, closeBrowser } from './dryRun.mjs'; import { spec } from '../walk240.mjs';
// REQ-240: the wizard's own header X is labelled Close; steps() must never press it, or the wizard is gone before the blocked preview shows.
const pick = '<button data-pick-replacement>Choose a replacement table</button>';
const wizard = `<div role=dialog><button aria-label=Close id=x>x</button><div id=body>step 1</div><button id=n>Next</button></div>`;
const page = (html) => `<!doctype html><body><button id=b>Build MVP</button><script>
b.onclick=()=>{document.body.insertAdjacentHTML('beforeend',${JSON.stringify(wizard)});let k=0;
document.getElementById('x').onclick=()=>document.querySelector('[role=dialog]').remove();
document.getElementById('n').onclick=()=>{k++;if(k==2)document.getElementById('body').innerHTML=${JSON.stringify(pick)};};};</script></body>`;
test('REQ-240: steps() reaches the pick button without closing the wizard through its header Close', async () => {
  const browser = await launch(); const p = await (await browser.newContext()).newPage(); p.setDefaultTimeout(4000);
  await p.route('http://fixture.test/**', (r) => r.fulfill({ contentType: 'text/html', body: page() }));
  await p.goto('http://fixture.test/'); await spec.steps(p, {});
  assert.equal(await p.locator('[data-pick-replacement]').count(), 1);
});
test('REQ-240: steps() goes on to the last step although the pick button already shows on step 1', async () => {
  const html = `<!doctype html><body><button id=b>Build MVP</button><script>
b.onclick=()=>{document.body.insertAdjacentHTML('beforeend','<div role=dialog><div id=body>step 1</div><button id=n>Next</button></div>');
document.getElementById('body').innerHTML=${JSON.stringify(pick)};let k=0;
document.getElementById('n').onclick=()=>{k++;if(k==2)document.getElementById('body').innerHTML=${JSON.stringify(pick)}+'<button disabled>All Good, Build it Now</button>';};};</script></body>`;
  const browser = await launch(); const p = await (await browser.newContext()).newPage(); p.setDefaultTimeout(4000);
  await p.route('http://fixture.test/**', (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await p.goto('http://fixture.test/'); await spec.steps(p, {});
  assert.equal(await p.getByRole('button', { name: /All Good, Build it Now/ }).count(), 1);
});
test.after(closeBrowser);
const good = `<div role=dialog><p id=t>These source tables are missing or not readable: a.b.c</p><button disabled>All Good, Build it Now</button><button>Back</button>${pick}</div><script>document.querySelector('[data-pick-replacement]').onclick=()=>{document.getElementById('t').textContent='Table to use for the use case'};</script>`;
dryRunSuite(test, assert, spec, good, [
  ['there is no pick button', good.replace(pick, '')],
  ['Build it Now is enabled', good.replace('<button disabled>', '<button>')],
], { session: '1' });

test('REQ-240: the refusals the missing source table provokes do not turn the row red, any other refusal does', () => {
  const bad = spec.expectedBad || [];
  const log = { badResponses: [...bad], consoleErrors: bad.map((b) => `Failed to load resource: the server responded with a status of ${b.split(' ')[0]} ()`), pageErrors: [] };
  assert.ok(bad.length >= 8);
  const r = applyExpected(log, bad);
  assert.deepEqual([r.badResponses, r.consoleErrors], [[], []]);
  const other = applyExpected({ ...log, badResponses: [...log.badResponses, '500 GET /api/x'] }, bad);
  assert.deepEqual(other.badResponses, ['500 GET /api/x']);
});
