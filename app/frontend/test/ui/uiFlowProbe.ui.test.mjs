// PROBE-AMR-2 (D-AMR-12 Q1): the in-repo ui-flow-review probe catches what REQ-608/609/640 forbid. Per field one planted-violation page and one clean page.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';

const PROBE = fs.readFileSync(new URL('./support/uiFlowProbe.js', import.meta.url), 'utf8');
let browser;
test.after(async () => { if (browser) await browser.close(); });
const run = async (html) => {
  if (!browser) browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
  try {
    await page.setContent(`<!doctype html><meta charset=utf-8><body style="margin:0;font:16px/24px sans-serif;background:#fff;color:#111">${html}</body>`);
    const out = await page.evaluate(PROBE);
    assert.equal(typeof out, 'string', 'the probe returns a JSON string');
    return JSON.parse(out);
  } finally { await page.close(); }
};
const FIELDS = ['hiddenChoices', 'plainChoices', 'smallTargets', 'lowContrast', 'wrapped', 'duplicates', 'unnamed', 'longLists', 'hiddenUnderFooter'];
const CLEAN = `<h1>Runs</h1><p>Pick a run.</p>
  <button style="min-width:120px;height:40px;background:#1d4ed8;color:#fff;border:0" data-variant="primary">Start run</button>
  <button style="min-width:120px;height:40px;background:#fff;color:#111;border:1px solid #888" data-variant="secondary">Cancel</button>
  <div role="radiogroup"><label style="display:flex;height:64px"><input type=radio name=a><svg width=20 height=20></svg> Daily</label><label style="display:flex;height:64px"><input type=radio name=a><svg width=20 height=20></svg> Weekly</label></div>
  <div style="background:#000"><span style="display:block;background:rgba(255,255,255,.1);color:#fff">White text on a translucent layer over black</span></div>
  <div style="background:#fef3c7"><span style="display:block;background:rgba(0,0,0,.04);color:#111">Dark text on a translucent layer</span></div>`;
const none = (r, except) => { for (const f of FIELDS) if (f !== except) assert.deepEqual(r[f], [], `${f} on a clean page`); };

test('PROBE-AMR-2: a clean page reports nothing in every field', async () => {
  const r = await run(CLEAN);
  none(r);
  assert.equal(r.primaries, 1, 'one filled primary');
});

test('PROBE-AMR-2: hiddenChoices reports a 2-6 option select and a menu button (B5, REQ-608)', async () => {
  const r = await run(`<select aria-label="Cadence"><option>Daily</option><option>Weekly</option><option>Monthly</option></select>
    <button aria-haspopup="menu" aria-label="More for run A" style="width:40px;height:40px">...</button>`);
  assert.ok(r.hiddenChoices.some((h) => /^select\(3\): Daily \| Weekly \| Monthly/.test(h)), JSON.stringify(r.hiddenChoices));
  assert.ok(r.hiddenChoices.includes('menu: More for run A'), JSON.stringify(r.hiddenChoices));
});

test('PROBE-AMR-2: plainChoices reports a 2-6 radio group that is not icon cards of 56 px (B5, REQ-608)', async () => {
  const r = await run(`<div role="radiogroup"><label><input type=radio name=a> Daily</label><label><input type=radio name=a> Weekly</label></div>`);
  assert.equal(r.plainChoices.length, 1, JSON.stringify(r.plainChoices));
  assert.match(r.plainChoices[0], /2 options, 2 without icon, 2 under 56px tall/);
});

test('PROBE-AMR-2: smallTargets reports a hit area under 24x24 px (I2, REQ-608 acceptance)', async () => {
  const r = await run(`<button aria-label="Close" style="width:12px;height:12px;padding:0">x</button><button style="width:24px;height:24px;padding:0">ok</button>`);
  assert.equal(r.smallTargets.length, 1, JSON.stringify(r.smallTargets));
  assert.match(r.smallTargets[0], /^Close 12x12$/);
});

test('PROBE-AMR-2: lowContrast reports text under 4.5:1 once translucent layers are composited (I1, REQ-608, REQ-609)', async () => {
  const r = await run(`<p style="color:#aaa">Pale grey on white</p>
    <div style="background:#fff"><div style="background:rgba(255,255,255,.5)"><span style="color:#bbb">Pale on translucent white</span></div></div>`);
  assert.equal(r.lowContrast.length, 2, JSON.stringify(r.lowContrast));
  assert.ok(r.lowContrast.every((l) => /^\d\.\d\d /.test(l)));
});

test('PROBE-AMR-2: primaries counts the visible filled primary buttons (D3, REQ-608 "1 filled primary per view")', async () => {
  const p = (t) => `<button data-variant="primary" style="height:40px;background:#1d4ed8;color:#fff;border:0">${t}</button>`;
  assert.equal((await run(p('Start') + p('Save'))).primaries, 2);
  assert.equal((await run(p('Start') + `<button data-variant="primary" hidden>Hidden</button>`)).primaries, 1);
  assert.equal((await run(`<button style="height:40px;background:#fff;color:#111;border:1px solid #888">Cancel</button>`)).primaries, 0);
});

test('PROBE-AMR-2: wrapped reports a button, tab or short cell label that wraps (E3, REQ-608)', async () => {
  const r = await run(`<button style="width:70px;height:60px">Save all changes now</button>
    <div role=tab style="width:70px">Overview of runs</div>`);
  assert.equal(r.wrapped.length, 2, JSON.stringify(r.wrapped));
  assert.deepEqual((await run(`<button style="white-space:nowrap;height:40px">Save all changes now</button>`)).wrapped, []);
});

test('PROBE-AMR-2: duplicates reports a repeated heading, description or control name (C2/C3, REQ-608, REQ-609)', async () => {
  const r = await run(`<h2>Consultant cost</h2><h2>Consultant cost</h2><button style="height:30px;width:80px">Save</button><button style="height:30px;width:80px">Save</button>`);
  assert.deepEqual(r.duplicates, ['2x Consultant cost', '2x Save']);
});

// Rules the retired req608Probe.probe.js had and the first uiFlowProbe lacked (PROBE-AMR-4, one probe).
test('PROBE-AMR-4: unnamed reports a control with no accessible name (I4, REQ-608)', async () => {
  const r = await run(`<button style="width:30px;height:30px"></button><button aria-label="Close" style="width:30px;height:30px"></button>`);
  assert.equal(r.unnamed.length, 1, JSON.stringify(r.unnamed));
  assert.match(r.unnamed[0], /^<button/);
});

test('PROBE-AMR-4: longLists reports a text of 6+ comma separated items (REQ-608 Lane2)', async () => {
  const r = await run(`<p>alpha, beta, gamma, delta, epsilon, zeta</p><p>one, two, three</p>`);
  assert.deepEqual(r.longLists, ['6 items: alpha, beta, gamma, delta, epsilon, zeta']);
});

test('PROBE-AMR-4: footer/action rects and hiddenUnderFooter report text cut by a sticky footer (F1/F3, REQ-608)', async () => {
  const r = await run(`<p style="position:fixed;top:620px;margin:0;height:40px">Cut by the footer</p>
    <footer style="position:fixed;bottom:0;left:0;width:900px;height:60px"><button data-variant="primary" style="width:100px;height:40px;background:#1d4ed8;color:#fff;border:0">Next</button></footer>`);
  assert.equal(r.footer.top, 640, JSON.stringify(r.footer));
  assert.equal(r.action.width, 100, JSON.stringify(r.action));
  assert.ok(r.dialog && r.dialog.width > 0);
  assert.deepEqual(r.hiddenUnderFooter, ['Cut by the footer']);
});

test('PROBE-AMR-4: primaries also counts an opaque dark fill that is not saturated (D3, REQ-608)', async () => {
  const b = (bg) => `<button style="height:40px;background:${bg};color:#fff;border:0">Go</button>`;
  assert.equal((await run(b('#111827') + b('#1d4ed8'))).primaries, 2);
  // REQ-608 D3 "1 filled primary per view": a light-gray secondary fill is not a filled primary.
  assert.equal((await run(b('#f3f4f6'))).primaries, 0);
});

test('PROBE-AMR-4: wrapped also reports a short cell taller than 3.2 line heights even on 1 text line (E3, REQ-608)', async () => {
  const r = await run(`<table><tr><td style="height:120px;padding:0">Short</td></tr><tr><td style="height:30px;padding:0">Fine</td></tr></table>`);
  assert.equal(r.wrapped.length, 1, JSON.stringify(r.wrapped));
  assert.match(r.wrapped[0], /^Short /);
});

// REQ-608 D-C66-1: the named allow list of decided popups; a new unnamed menu still fails.
test('REQ-608 probe: hiddenChoices skips only the named decided popups (More, Download, Currency over 100 options) and still flags an unnamed menu', async () => {
  const r = await run(`<div data-more-menu=""><button aria-haspopup="menu" style="width:60px;height:30px">More</button></div>
    <div data-run-download=""><button aria-haspopup="menu" style="width:60px;height:30px">Download</button></div>
    <span data-currency-select=""><input role="combobox" data-option-count="150" aria-label="Currency" style="width:80px;height:30px"></span>`);
  assert.deepEqual(r.hiddenChoices, [], JSON.stringify(r.hiddenChoices));
  const bad = await run(`<div data-more-menu=""><button aria-haspopup="menu" style="width:60px;height:30px">More</button></div>
    <button aria-haspopup="menu" style="width:60px;height:30px">Sort</button>
    <span data-currency-select=""><input role="combobox" data-option-count="5" aria-label="Currency" style="width:80px;height:30px"></span>
    <div data-more-menu=""><span><button aria-haspopup="menu" style="width:60px;height:30px">Nested</button></span></div>`);
  assert.deepEqual(bad.hiddenChoices, ['menu: Sort', 'menu: Currency', 'menu: Nested'], JSON.stringify(bad.hiddenChoices));
});

test('REQ-608 probe: a primary can be a link; a view with no primary still counts 0', async () => {
  const a = '<a href="#x" style="display:inline-block;height:40px;background:#1d4ed8;color:#fff">Open App</a>';
  assert.equal((await run(a)).primaries, 1, 'a primary link counts');
  assert.equal((await run('<a href="#x" style="display:inline-block;height:40px;background:#f3f4f6;color:#111">Docs</a><button style="height:40px;background:#f3f4f6;color:#111">Cancel</button>')).primaries, 0, 'no primary stays 0');
});

test('REQ-608 probe: hiddenUnderFooter ignores an in-flow block that is not pinned, and still flags a pinned footer over text', async () => {
  const body = (pos) => `<p style="position:absolute;top:620px;margin:0;height:40px">Cut text</p>
    <div style="position:${pos};top:640px;left:0;width:300px;height:60px"><button data-variant="primary" style="width:100px;height:40px;background:#1d4ed8;color:#fff;border:0">Next</button></div>`;
  assert.deepEqual((await run(body('absolute'))).hiddenUnderFooter, [], 'a non-pinned card is not a footer');
  assert.deepEqual((await run(body('fixed'))).hiddenUnderFooter, ['Cut text'], 'a pinned footer over text is flagged');
});

test('REQ-1230 probe: hiddenUnderFooter ignores text in columns a pinned footer does not cover, and flags it once the columns overlap', async () => {
  const body = (left) => `<p style="position:fixed;top:620px;left:${left}px;margin:0;height:40px">Beside the footer</p>
    <footer style="position:fixed;top:640px;left:0;width:300px;height:60px"><button data-variant="primary" style="width:100px;height:40px;background:#1d4ed8;color:#fff;border:0">Next</button></footer>`;
  assert.deepEqual((await run(body(400))).hiddenUnderFooter, [], 'text right of the footer is not under it');
  assert.deepEqual((await run(body(100))).hiddenUnderFooter, ['Beside the footer'], 'text over the footer columns is flagged');
});
