import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';

process.env.WALK_APP = 'http://app.test'; process.env.WALK_TOKEN = 'tok';
process.argv.push('--session', 's1', '--uc', 'u1', '--mvp-app', 'http://mvp.test/app/');
const { STEPS } = await import('../walknewwalk6.mjs');
const run = (req, page) => STEPS.find((s) => s.req === req).fn({ page, vp: 'desktop' });

const match = (pat, s) => (pat instanceof RegExp ? pat.test(s) : pat === undefined || String(s) === String(pat) || false);
class Loc {
  constructor(page, els) { this.page = page; this.els = els; }
  vis() { return this.els.filter((e) => !e.hidden); }
  first() { return new Loc(this.page, this.els.slice(0, 1)); }
  last() { return new Loc(this.page, this.els.slice(-1)); }
  nth(i) { return new Loc(this.page, this.els.slice(i, i + 1)); }
  locator(s) { return this.page.locator(s); }
  getByRole(r, o) { return this.page.getByRole(r, o); }
  getByText(t) { return this.page.getByText(t); }
  getByLabel(t) { return this.page.getByLabel(t); }
  filter({ hasText } = {}) { return hasText === undefined ? this : new Loc(this.page, this.els.filter((e) => (hasText instanceof RegExp ? hasText.test(e.text || '') : String(e.text || '').includes(hasText)))); }
  or(o) { return new Loc(this.page, [...this.els, ...o.els]); }
  async count() { return this.vis().length; }
  async allInnerTexts() { return this.vis().map((e) => e.text || ''); }
  async innerText() { const e = this.vis()[0]; if (!e) throw new Error('no element'); return e.text || ''; }
  async isVisible() { return this.vis().length > 0; }
  async isEnabled() { return this.vis().length > 0 && !this.vis()[0].disabled; }
  async getAttribute(n) { return this.els[0]?.attrs?.[n] ?? null; }
  async waitFor() { if (!this.vis().length) throw new Error('timeout'); }
  async evaluate(fn) { return fn(this.els[0].props || { scrollWidth: 10, clientWidth: 10 }); }
  async click() { const e = this.vis()[0]; if (!e) throw new Error('no element'); e.onClick?.(this.page); }
  async check() { }
  async fill(v) { this.els[0].value = v; }
  async press() { this.els[0].onPress?.(this.page, this.els[0].value); }
}
class FakePage extends EventEmitter {
  constructor(site) { super(); this.site = site; this.els = []; this.u = ''; this.routes = []; this.nav = 0; }
  url() { return this.u; }
  load(u) { this.u = u; this.els = this.site(u, this) || []; }
  async goto(u) { this.load(u); this.fire(); }
  async reload() { this.load(this.u); this.fire(); }
  fire() { this.aborted = false; for (const [, h] of this.routes) h({ request: () => ({ resourceType: () => 'script' }), abort: () => { this.aborted = true; }, continue: () => {} }); if (this.aborted && this.onAborted) this.els = this.onAborted(); }
  async route(re, h) { this.routes.push([re, h]); }
  reveal(sel) { for (const e of this.els) if (e.sel?.includes(sel)) e.hidden = false; }
  add(...e) { this.els.push(...e); }
  async waitForLoadState() {} async waitForTimeout() {} async waitForFunction() {} async screenshot() {}
  locator(sel) {
    if (sel === 'body') return new Loc(this, [{ text: this.els.filter((e) => !e.hidden).map((e) => e.text || '').join(' ') }]);
    const parts = sel.includes(',') && !sel.includes('"') ? sel.split(',').map((x) => x.trim()) : [sel];
    const out = []; for (const e of this.els) if (parts.some((p) => e.sel?.includes(p)) || (parts.length === 1 && e.sel?.includes(sel))) out.push(e);
    if (sel.includes(',') && sel.includes('"')) for (const e of this.els) if (sel.split(', ').some((p) => e.sel?.includes(p.trim())) && !out.includes(e)) out.push(e);
    return new Loc(this, out);
  }
  getByRole(r, { name, exact } = {}) { return new Loc(this, this.els.filter((e) => e.role === r && (name === undefined || (name instanceof RegExp ? name.test(e.name || e.text || '') : exact ? (e.name || e.text) === name : String(e.name || e.text).includes(name))))); }
  getByText(t) { return new Loc(this, this.els.filter((e) => (t instanceof RegExp ? t.test(e.text || '') : String(e.text || '').includes(t)))); }
  getByLabel(t) { return new Loc(this, this.els.filter((e) => e.attrs?.label === t)); }
  getByPlaceholder(t) { return new Loc(this, this.els.filter((e) => e.attrs?.placeholder && match(t, e.attrs.placeholder))); }
}
const el = (text, sel, extra = {}) => ({ text, sel: [].concat(sel), ...extra });
const verdictOf = (r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.evidence}`;

test('REQ-182: an unexplained cannot line and a second quality wording fail; the real wording with a reason passes', async () => {
  const mk = (count, cannot) => (u) => (u.includes('#/review/') ? [el('', '[data-run-box]'), el(count, '[data-testid="quality-bar-counts"]')]
    : [el('Cannot estimate yet. It needs a rule once you set one, because', 'x'), el(cannot, '[data-value-estimate]'), el(cannot, '[data-value-estimate="cannot"]')]);
  const bad = await run('REQ-182', new FakePage(mk('2 use cases meet the bar', 'Cannot estimate yet.')));
  assert.equal(bad.ok, false, verdictOf(bad)); assert.match(bad.evidence, /quality count|gives no reason/);
  const unreasoned = await run('REQ-182', new FakePage(mk('2 of 5 use cases meet your quality bar', 'Cannot estimate yet: because.')));
  assert.equal(unreasoned.ok, false, verdictOf(unreasoned)); assert.match(unreasoned.evidence, /gives no reason/);
  const good = await run('REQ-182', new FakePage(mk('2 of 5 use cases meet your quality bar', "Cannot estimate yet: this use case's money rule values each record by its amount. Set a fixed amount to estimate.")));
  assert.equal(good.ok, true, verdictOf(good));
  const none = await run('REQ-182', new FakePage((u) => (u.includes('#/review/') ? [el('', '[data-run-box]')] : [])));
  assert.match(none.evidence, /^BLOCKED/);
  const noCannot = await run('REQ-182', new FakePage((u) => (u.includes('#/review/') ? [el('', '[data-run-box]'), el('2 of 5 use cases meet your quality bar', '[data-testid="quality-bar-counts"]')] : [el('Estimated 100 USD', '[data-value-estimate]')])));
  assert.match(noCannot.evidence, /^BLOCKED/);
});

test('REQ-188: a Monitor card that never leaves Loading fails even when the nav says Discover', async () => {
  const mk = (card) => () => [el('Discover Launch Runs', 'nav'), el(card, '[data-testid="monitor-status"]')];
  const bad = await run('REQ-188', new FakePage(mk('Loading\nLoading the run...')));
  assert.equal(bad.ok, false, verdictOf(bad));
  const refused = await run('REQ-188', new FakePage(mk('Cannot read this run\ngo/inspire cannot read this run')));
  assert.equal(refused.ok, false); assert.match(refused.evidence, /Cannot read this run/);
  const running = await run('REQ-188', new FakePage(mk('Running\n6% complete')));
  assert.equal(running.ok, true, verdictOf(running));
  const none = await run('REQ-188', new FakePage(() => [el('Discover', 'nav')]));
  assert.equal(none.ok, false); assert.match(none.evidence, /no run status card/);
});

const wizardSite = (result, { label = 'Hold back a share of records to measure impact', clipped = false } = {}) => (u, pg) => [
  el('', '[data-run-box]'), { role: 'checkbox', name: 'Select u1', attrs: { 'aria-label': 'Select u1' }, sel: [] }, { role: 'button', name: 'Build MVP', text: 'Build MVP', sel: ['[data-build-now]'], onClick: (p) => p.reveal('[data-progress-show]') },
  el('Review & build', ['[role=dialog]', '[data-step-go="summary"]', '[data-step-go]']), el(result, '[data-picked-row="result"] [data-picked-value]'),
  el(label, '[data-picked-row="holdout"] dt', { props: { scrollWidth: clipped ? 200 : 100, clientWidth: 100 } }), el('Show progress', '[data-progress-show]', { hidden: true })];
test('REQ-194: a three-part result table path fails, the short name with intact label and Show progress passes', async () => {
  const bad = await run('REQ-194', new FakePage(wizardSite('main.analytics.uc_results')));
  assert.equal(bad.ok, false, verdictOf(bad)); assert.match(bad.evidence, /readable name/);
  const cut = await run('REQ-194', new FakePage(wizardSite('uc_results', { clipped: true })));
  assert.equal(cut.ok, false); assert.match(cut.evidence, /cut off/);
  const good = await run('REQ-194', new FakePage(wizardSite('uc_results')));
  assert.equal(good.ok, true, verdictOf(good));
  const noRow = await run('REQ-194', new FakePage((u, p) => wizardSite('x')(u, p).filter((e) => !e.sel.includes('[data-picked-row="result"] [data-picked-value]'))));
  assert.equal(noRow.ok, false); assert.match(noRow.evidence, /no Result table row/);
});

const guardCard = () => [el('go/inspire could not finish loading because the network connection changed. Reload to try again.', '[data-boot-guard="network"]'), el('Reload', '[data-boot-guard="network"] button', { role: 'button' })];
test('REQ-196: a blank or loading-text page after the aborted scripts fails; the boot guard message with Reload passes; aborted-script noise is not counted', async () => {
  const mk = (after) => { const p = new FakePage(() => [el('Loading go/inspire, please wait a moment', 'x')]); p.onAborted = after; return p; };
  const bad = await run('REQ-196', mk(() => [el('Loading go/inspire, please wait a moment', 'x')]));
  assert.equal(bad.ok, false, verdictOf(bad)); assert.match(bad.evidence, /no visible message/);
  const good = await run('REQ-196', mk(guardCard));
  assert.equal(good.ok, true, verdictOf(good));
  const seen = []; const p = mk(guardCard); p.on('console', (m) => seen.push(m.text())); await run('REQ-196', p);
  p.emit('console', { text: () => 'Failed to load resource: net::ERR_CONNECTION_ABORTED' }); p.emit('console', { text: () => 'TypeError other' });
  assert.deepEqual(seen, ['TypeError other']);
});

const genieSite = (answers) => () => { const pg = [];
  const input = { attrs: { label: 'Your question' }, role: 'textbox', sel: [], onPress: (p, q) => p.add(el(answers[q] ?? '', '.msg--genie')) };
  pg.push(input, el('Ask Genie', 'x', { role: 'button' }), el('Genie counted 12 records in the last 30 days.', 'old')); return pg; };
const COUNT_Q = 'How many records were added in the last 30 days?'; const OFF_Q = 'What is the weather on Mars?';
const POLITE = "Sorry, I can only help with questions about this use case. Try asking, for example:\n- How many records are there?\n- Which record is the oldest?";
test('REQ-212: a terse refusal fails even when the page says Ask Genie; counted note and polite refusal pass', async () => {
  const bad = await run('REQ-212', new FakePage(genieSite({ [COUNT_Q]: 'Twelve. Genie counted 12 records in the last 30 days.', [OFF_Q]: 'This is not related to this use case.' })));
  assert.equal(bad.ok, false, verdictOf(bad)); assert.match(bad.evidence, /polite refusal/);
  const old = await run('REQ-212', new FakePage(genieSite({ [COUNT_Q]: 'There were 12. counted 12 for every row of every run.', [OFF_Q]: POLITE })));
  assert.equal(old.ok, false); assert.match(old.evidence, /confusing counted note/);
  const good = await run('REQ-212', new FakePage(genieSite({ [COUNT_Q]: 'There were 12. Genie counted 12 records in the last 30 days.', [OFF_Q]: POLITE })));
  assert.equal(good.ok, true, verdictOf(good));
  const nonote = await run('REQ-212', new FakePage(genieSite({ [COUNT_Q]: 'There were 12.', [OFF_Q]: POLITE })));
  assert.match(nonote.evidence, /^BLOCKED/);
});

const vibeSite = (waiting) => () => [el('', '[data-run-box]'),
  el('Add or change features', 'b', { role: 'button', onClick: (p) => p.reveal('[data-vibe-features-dialog]') }), el('Add or change features', '[data-vibe-features-dialog]', { hidden: true }),
  el('', '[data-vibe-features-dialog] [data-vibe-box="mvp"] textarea'), { sel: ['[data-vibe-features-dialog] button'], text: 'Add vibe', role: 'button', onClick: (p) => { if (waiting) p.add(el(waiting, '[data-vibe-features-dialog] [data-waiting="ask"]')); } },
  { attrs: { placeholder: 'Ask about the data' }, sel: [], role: 'textbox' }];
test('REQ-227: a vibe that is not listed (no-op) fails, jargon in the line fails, a plain listed ask passes', async () => {
  const noop = await run('REQ-227', new FakePage(vibeSite('')));
  assert.equal(noop.ok, false, verdictOf(noop)); assert.match(noop.evidence, /not listed/);
  const jargon = await run('REQ-227', new FakePage(vibeSite('“remove the KPI” Not built: the __constraints companion')));
  assert.equal(jargon.ok, false); assert.match(jargon.evidence, /__|companion/);
  const good = await run('REQ-227', new FakePage(vibeSite('“remove the KPI”')));
  assert.equal(good.ok, true, verdictOf(good));
});

const withDefaults = async (body, fn) => { const old = globalThis.fetch; globalThis.fetch = async () => ({ status: 200, text: async () => JSON.stringify(body) }); try { return await fn(); } finally { globalThis.fetch = old; } };
test('REQ-234: the installed App must show the installer tag; a tag only on the generated App page fails', async () => {
  await withDefaults({ releaseLabel: 'v1.5.3' }, async () => {
    const bad = await run('REQ-234', new FakePage((u) => (u.startsWith('http://mvp.test') ? [el('footer v1.5.3 installer v1.5.3', 'x')] : [el('go/inspire', 'x')])));
    assert.equal(bad.ok, false, verdictOf(bad)); assert.match(bad.evidence, /no release tag visible/);
    const wrong = await run('REQ-234', new FakePage(() => [el('v1.5.2', '[data-release-tag]:visible')]));
    assert.equal(wrong.ok, false); assert.match(wrong.evidence, /differs from the installer tag/);
    const good = await run('REQ-234', new FakePage(() => [el('v1.5.3', '[data-release-tag]:visible')]));
    assert.equal(good.ok, true, verdictOf(good));
  });
  await withDefaults({ releaseLabel: 'dev-build' }, async () => {
    const odd = await run('REQ-234', new FakePage(() => [el('dev-build', '[data-release-tag]:visible')]));
    assert.equal(odd.ok, false); assert.match(odd.evidence, /not a release tag/);
  });
});

const buildSite = (status, label) => () => [el('', '[data-run-box]'), el('MVP', 'x'), ...(status ? [el(status, '[data-build-reason]')] : []), el(label, '[data-stage]')];
test('REQ-237: an id in a part label fails, no status at all is BLOCKED (not a pass on the word MVP), titles pass', async () => {
  const none = await run('REQ-237', new FakePage(buildSite('', 'Notebook')));
  assert.equal(none.ok, false, verdictOf(none)); assert.match(none.evidence, /^BLOCKED/);
  const bad = await run('REQ-237', new FakePage(buildSite('Building the App', 'Page n06_u01')));
  assert.equal(bad.ok, false); assert.match(bad.evidence, /internal id shown/);
  const good = await run('REQ-237', new FakePage(buildSite('Building the App', 'Merge Duplicate Customer Records')));
  assert.equal(good.ok, true, verdictOf(good));
});

const dupSite = ({ quiet = '', genie = 'Ask Genie Answers about Merge Duplicate Customer Records', runs = 'Runs' } = {}) => () => [el('Merge Duplicate Customer Records ' + quiet, 'x'),
  el('Ask Genie', 'b', { role: 'button', onClick: (p) => p.reveal('[aria-label="Ask Genie"] .g-h') }), el(genie, '[aria-label="Ask Genie"] .g-h', { hidden: true }),
  el('Runs', 'l', { role: 'link', onClick: (p) => p.reveal('section[aria-label="Runs"] h2') }), el(runs, 'section[aria-label="Runs"] h2', { hidden: true })];
test('REQ-258: forecast copy, an id in the Ask Genie title or a wrong Runs heading fail; a clean duplicate-merge App passes', async () => {
  const fc = await run('REQ-258', new FakePage(dupSite({ quiet: 'What would raise it: more history so the forecast can beat a simple guess' })));
  assert.equal(fc.ok, false, verdictOf(fc)); assert.match(fc.evidence, /forecast copy/);
  const id = await run('REQ-258', new FakePage(dupSite({ genie: 'Ask Genie N06-U01' })));
  assert.equal(id.ok, false); assert.match(id.evidence, /Ask Genie title/);
  const head = await run('REQ-258', new FakePage(dupSite({ runs: 'Run history' })));
  assert.equal(head.ok, false); assert.match(head.evidence, /Runs" heading/);
  const good = await run('REQ-258', new FakePage(dupSite()));
  assert.equal(good.ok, true, verdictOf(good));
  const other = await run('REQ-258', new FakePage(() => [el('Churn dashboard', 'x')]));
  assert.match(other.evidence, /^BLOCKED/);
});
