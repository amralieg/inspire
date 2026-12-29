process.env.WALK_APP = 'http://app.test';
process.argv.push('--profile', 'Acme', '--session', 'S1', '--uc', 'U1', '--mvp-app', 'http://app.test', '--tx-tables', 'c.s.orders,c.s.sales');
import test from 'node:test';
import assert from 'node:assert/strict';
import { launch, closeBrowser } from './dryRun.mjs';
const { STEPS } = await import('../nw7Steps.mjs');
const { checks } = await import('../rowwalk.mjs');
const D = await import('../nw7libD.mjs');
const step = (id) => STEPS.find((s) => s.req === id).fn;
test.after(closeBrowser);

async function pageOf(html, viewport = { width: 1440, height: 900 }) {
  const p = await (await (await launch()).newContext({ viewport })).newPage(); p.setDefaultTimeout(2500);
  await p.route(/^http:\/\/app\.test/, (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: `<!doctype html><body>${html}</body>` }));
  return p;
}
const ok = (r) => assert.equal(r.ok, true, r.evidence);
const notMet = (r, re) => { assert.equal(r.ok, false); assert.match(r.evidence, re); };

const profile = (restores) => `<button id=s>Start New Discovery</button><div id=w></div><script>
s.onclick=()=>{const v=localStorage.p||'';const sh=${restores}?v:(v?'':'p1');w.innerHTML='<select data-launch-profile><option value="">No profile</option><option value="p1"'+(sh?' selected':'')+'>Acme: updated by x</option></select>';w.firstChild.onchange=e=>{localStorage.p=e.target.value}}</script>`;
test('REQ-390: a picked profile is restored after reload and the picker names it', async () => { ok(await step('REQ-390')({ page: await pageOf(profile(true)) })); });
test('REQ-390: a preselected fresh picker that loses the profile on restore FAILs (old step passed it)', async () => { notMet(await step('REQ-390')({ page: await pageOf(profile(false)) }), /No profile/); });

const dlg = (extra, bodyStyle = '') => `<div data-run-box>run</div><button id=o>Edit value</button><script>o.onclick=()=>{document.body.insertAdjacentHTML('beforeend',${JSON.stringify(`<div role=dialog style="position:fixed;top:0;left:0;width:600px;height:500px"><div data-wizard-body style="overflow:auto;height:400px;${bodyStyle}"><div data-wizard-page=terms><p data-step-question>Accept?</p><p data-step-explainer>Later.</p>${extra}<input type=checkbox data-value-accept></div></div><button>Accept and save</button></div>`)})}</script>`;
test('REQ-496b: Save step with tick and Save in view and one question passes', async () => { ok(await step('REQ-496b')({ page: await pageOf(dlg('')), vp: 'desktop' })); });
test('REQ-496b: an extra explainer line fails', async () => { notMet(await step('REQ-496b')({ page: await pageOf(dlg('<p data-step-explainer>more</p>')), vp: 'desktop' }), /one question and one explainer/); });
test('REQ-496b: a scrolling body fails', async () => { notMet(await step('REQ-496b')({ page: await pageOf(dlg('<div style="height:900px"></div>')), vp: 'desktop' }), /does not scroll/); });

const stubFetch = (map) => { globalThis.fetch = async (u) => { const k = Object.keys(map).find((x) => String(u).includes(x)); const body = k ? map[k] : {}; return { status: 200, text: async () => JSON.stringify(body) }; }; };
const results = (uses, reasons) => ({ '/api/defaults': { inspireDatabase: 'c.d', warehouseId: 'w' }, '/api/inspire/results': { results: { use_cases: uses.map((t) => ({ 'Tables Involved': t })), table_coverage: { reasons } } } });
const covPage = (lis) => `<div data-run-box>run</div><div data-table-coverage><ul>${lis.map((l) => `<li>${l}</li>`).join('')}</ul></div>`;
test('REQ-413: every transaction table used or reasoned passes', async () => {
  stubFetch(results(['c.s.orders'], { 'c.s.sales': 'joins c.s.orders but no use case used it' }));
  ok(await step('REQ-413')({ page: await pageOf(covPage(['<span>c.s.sales</span> (business): joins c.s.orders but no use case used it'])) }));
});
test('REQ-413: a table neither used nor reasoned FAILs although no "missed" word is shown (old passed)', async () => {
  stubFetch(results(['c.s.orders'], {}));
  notMet(await step('REQ-413')({ page: await pageOf(covPage([])) }), /missed: c\.s\.sales/);
});
test('REQ-413: a reason in the data but not stated on Review FAILs', async () => {
  stubFetch(results(['c.s.orders'], { 'c.s.sales': 'no key' }));
  notMet(await step('REQ-413')({ page: await pageOf(covPage([])) }), /states why c\.s\.sales/);
});

test('REQ-580: judgeRules needs All Tables recorded, full coverage and no labelling pass', async () => {
  const base = { ...results(['c.s.orders', 'c.s.sales'], {}), '/api/inspire/session': { widget_values: { table_election_mode: 'All Tables' } }, '/api/inspire/labels/progress': { total: 0, state: 'none' } };
  stubFetch(base); let c = checks(); assert.equal(await D.judgeRules(c, '5', ['c.s.orders', 'c.s.sales']), ''); assert.deepEqual(c.failures, []);
  stubFetch({ ...base, '/api/inspire/session': { widget_values: { table_election_mode: 'Let go/inspire decide' } } }); c = checks(); await D.judgeRules(c, '5', ['c.s.orders']); assert.match(c.failures.join(), /not All Tables/);
  stubFetch({ ...base, '/api/inspire/labels/progress': { total: 4, state: 'done' } }); c = checks(); await D.judgeRules(c, '5', ['c.s.orders']); assert.match(c.failures.join(), /labelling pass/);
  stubFetch(results(['c.s.orders'], {})); c = checks(); await D.judgeRules(c, '5', ['c.s.orders', 'c.s.sales']); assert.match(c.failures.join(), /missed: c\.s\.sales/);
});
test('REQ-580: setElection reports a missing control and sets All Tables when present', async () => {
  const go = async (h) => { const p = await pageOf(h); await p.goto('http://app.test/'); return p; };
  assert.match(await D.setElection(await go('<p>x</p>'), 'All Tables'), /no More settings block/);
  assert.match(await D.setElection(await go('<details data-wiz-advanced open><summary>More</summary></details>'), 'All Tables'), /no Table Election control/);
  const q = await go('<details data-wiz-advanced open><summary>More</summary><button>Settings</button><select><option value="Let go/inspire decide">d</option><option value="All Tables">a</option></select></details>');
  assert.equal(await D.setElection(q, 'All Tables'), '');
});

const cur = (broken) => `<input id=run-currency value="USD $ US Dollar"><div id=l></div><script>document.getElementById('run-currency').onfocus=()=>{l.innerHTML='<li id="run-currency-listbox-EUR">EUR</li>';l.firstChild.onclick=()=>{document.getElementById('run-currency').value=${broken ? '"USD $ US Dollar"' : '"EUR € Euro"'}}}</script>`;
test('REQ-789: setCurrency picks EUR from the combobox; a control that ignores the pick is seen', async () => {
  let p = await pageOf(cur(false)); await p.goto('http://app.test/'); assert.equal(await D.setCurrency(p, 'EUR'), ''); assert.match(await D.currencyShown(p), /^EUR/);
  p = await pageOf(cur(true)); await p.goto('http://app.test/'); await D.setCurrency(p, 'EUR'); assert.doesNotMatch(await D.currencyShown(p), /^EUR/);
});
test('REQ-789: judgeEur fails on a USD figure and passes when every figure shows EUR', async () => {
  stubFetch({}); let c = checks(); let p = await pageOf('<div data-run-box>run</div><div data-value-yearly>€1.2M</div><div data-run-value>€3M a year</div>'); await D.judgeEur(c, p, 'E1'); assert.deepEqual(c.failures, []);
  c = checks(); p = await pageOf('<div data-run-box>run</div><div data-value-yearly>€1.2M</div><div data-value-yearly>$900K</div>'); await D.judgeEur(c, p, 'E1'); assert.match(c.failures.join(), /every value figure shows EUR/);
  c = checks(); p = await pageOf('<div data-run-box>run</div>'); await D.judgeEur(c, p, 'E1'); assert.match(c.failures.join(), /Review shows value figures/);
});

const measure = (extra = '') => `<div data-run-box data-row-key=U1>run</div><div data-mvp-value><button data-value-calculate id=o>Calculate value</button></div><script>
window.n=0;o.onclick=()=>{document.body.insertAdjacentHTML('beforeend','<div role=dialog><h2 id=calculate-value-title>${extra || 'Calculating Value at Stake for X'}</h2><div data-wizard-page=terms><input type=checkbox data-value-accept></div><button id=sv>Accept and save</button></div>');sv.onclick=()=>{window.n++;document.body.insertAdjacentHTML('beforeend','<div data-wizard-page=save>saved</div>')}}</script>`;
const history = (len) => ({ '/api/defaults': { inspireDatabase: 'c.d', warehouseId: 'w' }, '/api/inspire/value/answers/history': { history: len } });
test('REQ-440: Measure panel opens the same value dialog and one version is saved', async () => {
  let calls = 0; globalThis.fetch = async (u) => { const k = String(u); const body = k.includes('/history') ? { history: Array(calls++ ? 3 : 2).fill({}) } : { inspireDatabase: 'c.d', warehouseId: 'w' }; return { status: 200, text: async () => JSON.stringify(body) }; };
  ok(await step('REQ-440')({ page: await pageOf(measure()) }));
});
test('REQ-440: a save that adds no version FAILs; a different dialog FAILs', async () => {
  stubFetch(history([{}, {}])); notMet(await step('REQ-440')({ page: await pageOf(measure()) }), /one value version saved/);
  stubFetch(history([{}, {}])); notMet(await step('REQ-440')({ page: await pageOf(measure('Something else')) }), /same value wizard/);
});
test('REQ-440: no panel is BLOCKED, not PASS', async () => { stubFetch(history([])); const r = await step('REQ-440')({ page: await pageOf('<div data-run-box data-row-key=U1>run</div>') }); notMet(r, /^BLOCKED/); });

const factor = (n, bar = true, dup = '') => `<div data-run-box>run</div><button id=o>Edit value</button><script>o.onclick=()=>{document.body.insertAdjacentHTML('beforeend',${JSON.stringify(`<div role=dialog><div data-ask=a1><p>${dup || 'Orders a month'}</p></div><div data-wizard-page=factors>${Array.from({ length: n }, (_, i) => `<section data-factor=f${i} aria-label="Index ${i}"><span data-choice-question>Does Index ${i} change your extra sales?</span>${bar ? '<div data-factor-bar></div>' : ''}<input type=range></section>`).join('')}</div></div>`)})}</script>`;
test('REQ-494: AI factors with own question and visuals, distinct from the questions, pass', async () => { ok(await step('REQ-494')({ page: await pageOf(factor(2)) })); });
test('REQ-494: a factor without its visual FAILs; a repeated question FAILs; no factor step is BLOCKED', async () => {
  notMet(await step('REQ-494')({ page: await pageOf(factor(2, false)) }), /visuals/);
  notMet(await step('REQ-494')({ page: await pageOf(factor(1, true, 'Index 0')) }), /beyond the question steps/);
  notMet(await step('REQ-494')({ page: await pageOf(factor(0)) }), /^BLOCKED/);
});

const app = (rows, story) => `<main class=main><table><tbody>${rows.map((t) => `<tr><td><span class="tier tier--${t}">${t}</span></td></tr>`).join('')}</tbody></table></main><script>document.querySelector('tr').onclick=()=>{document.body.insertAdjacentHTML('beforeend','<dialog class=drawer open>${story}</dialog>')}</script>`;
const story = (lead, plain = '<p>What happened.</p><p>Why it matters.</p>', act = '<p class=st-do>Do this.</p>') => `<section data-story><h3 data-story-head>Up 5</h3><p class=st-lead>${lead}</p>${plain}${act}</section>`;
const rows = (a, r) => [...Array(a).fill('act-now'), ...Array(r).fill('review')];
test('REQ-536: short headline with what/why/do and Act now within max(3,20%) passes', async () => { ok(await step('REQ-536')({ page: await pageOf(app(rows(3, 17), story('Late orders are rising fast.'))) })); });
test('REQ-536: a 13-word headline, a missing do line and an oversized Act now each FAIL', async () => {
  notMet(await step('REQ-536')({ page: await pageOf(app(rows(3, 17), story('one two three four five six seven eight nine ten eleven twelve thirteen'))) }), /words \(1 to 12\)/);
  notMet(await step('REQ-536')({ page: await pageOf(app(rows(3, 17), story('Short head.', undefined, ''))) }), /do line/);
  notMet(await step('REQ-536')({ page: await pageOf(app(rows(10, 10), story('Short head.'))) }), /Act now 10 <= max/);
});
test('REQ-536: a list with unflagged rows is BLOCKED, never PASS', async () => { notMet(await step('REQ-536')({ page: await pageOf(app([...rows(3, 5), 'monitor'], story('Short head.'))) }), /^BLOCKED.*not flagged/); });
