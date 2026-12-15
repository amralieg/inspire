// REQ-616 (fix616f): every one of the 26 reviewed NO-EFFECT controls has a class, and an unreviewed no-op stays a defect.
import test from 'node:test'; import assert from 'node:assert/strict';
import { classifyNoop, CLASSIFIED_26, NOOP_CLASSES } from '../walk616_classes.mjs';
test('26 controls classified, every no-op class is documented', () => {
  assert.equal(Object.keys(CLASSIFIED_26).length, 26);
  for (const c of Object.values(CLASSIFIED_26)) assert.ok(c === 'EFFECT' || NOOP_CLASSES[c], c);
});
test('classifyNoop maps each page state to its class', () => {
  assert.equal(classifyNoop({ ownAria: 'aria-current=page', tag: 'button' }), 'CURRENT-PAGE');
  assert.equal(classifyNoop({ ownAria: 'aria-checked=true', tag: 'button' }), 'SELECTED');
  assert.equal(classifyNoop({ ownAria: 'aria-pressed=true', tag: 'button' }), 'SELECTED');
  assert.equal(classifyNoop({ ownAria: 'aria-expanded=true', tag: 'button' }), 'OPEN-PANEL');
  assert.equal(classifyNoop({ tag: 'input' }), 'NOT-A-CONTROL');
  assert.equal(classifyNoop({ tag: 'div', ownText: 'No run open' }), 'NOT-A-CONTROL');
  assert.equal(classifyNoop({ tag: 'input', disabled: true }), 'DISABLED');
});
test('an unreviewed no-op button stays a defect', () => {
  assert.equal(classifyNoop({ ownAria: 'aria-checked=false', tag: 'button', ownText: 'Save' }), 'DEFECT');
  assert.equal(classifyNoop({ tag: 'button', ownText: 'Nothing happens' }), 'DEFECT');
});

// REQ-616 (fix616g): the walk tables name what a user reaches, not what the App's data holds, and a refusal the page shows is not a FAIL.
import { isShownRefusal } from '../walk616_classes.mjs';
import { reach, FIRST_CARD, COLUMN_SELECT, FIRST_OPEN, NO_RUN_OPEN } from '../walk616_openers.mjs';
import { expectOn, closeBrowser } from './dryRun.mjs';
test.after(closeBrowser);
test('a select with one option is a reviewed no-op, a select with two is not', () => {
  assert.equal(classifyNoop({ tag: 'select', options: 1 }), 'ONLY-CHOICE');
  assert.equal(classifyNoop({ tag: 'select', options: 3 }), 'DEFECT');
});
test('isShownRefusal: only a 403 on GET /api/run/<id> that the page explains', () => {
  const d = { badResponses: ['403 GET /api/run/556385688381677'], consoleErrors: ['Failed to load resource: the server responded with a status of 403 ()'] };
  assert.equal(isShownRefusal({ ...d, text: 'Cannot read this run' }), true);
  assert.equal(isShownRefusal({ ...d, text: 'Loading the run...' }), false);
  assert.equal(isShownRefusal({ ...d, badResponses: ['500 GET /api/run/1'], text: 'Cannot read this run' }), false);
  assert.equal(isShownRefusal({ ...d, pageErrors: ['x'], text: 'Cannot read this run' }), false);
  assert.equal(isShownRefusal({ text: 'Cannot read this run' }), false);
});
const settle = (page, ms) => page.waitForTimeout(Math.min(ms, 50));
const USE_CASES = (sel) => `<nav aria-label="Deployed use cases"><ul><li><button onclick="document.getElementById('d').innerHTML='<summary>x</summary><button>Details</button><select aria-label=&quot;Column to load groups for&quot;><option>a</option><option>b</option></select>'">First case</button></li><li><button>${sel}</button></li></ul></nav><div id="d"></div>`;
test('reach opens the first use case a user can see, whatever it is called, then finds Details and the column select', async () => {
  const spec = { id: 'r', async expect(page) { const out = {}; out.d = (await reach(page, [FIRST_CARD], 'Details', settle)).why; out.c = (await reach(page, [FIRST_CARD], COLUMN_SELECT, settle)).why; out.card = (await reach(page, [], FIRST_CARD, settle)).why; return out; } };
  assert.deepEqual(await expectOn(spec, USE_CASES('Second case')), { d: '', c: '', card: '' });
});
test('reach says no-data when the page lists nothing, opener-missing for a plain missing control', async () => {
  const spec = { id: 'r', async expect(page) { return [(await reach(page, [], FIRST_OPEN, settle)).why, (await reach(page, [], COLUMN_SELECT, settle)).why, (await reach(page, [], 'Nope', settle)).why]; } };
  assert.deepEqual(await expectOn(spec, '<p>nothing listed</p>'), ['no-data', 'no-data', 'opener-missing']);
});
test('reach finds the first Open of a list and the No run open text', async () => {
  const spec = { id: 'r', async expect(page) { return [(await reach(page, [], FIRST_OPEN, settle)).why, (await reach(page, [], NO_RUN_OPEN, settle)).why]; } };
  assert.deepEqual(await expectOn(spec, '<p>No run open</p><button>Open</button><button>Open</button>'), ['', '']);
});
test('reach clicks the first copy of a control the page lists twice that a user can click', async () => {
  const spec = { id: 'r', async expect(page) { const { el } = await reach(page, [], 'About this value', settle); return el ? await el.getAttribute('data-n') : null; } };
  assert.equal(await expectOn(spec, '<div style="position:relative"><button aria-label="About this value" data-n="1">i</button><div style="position:absolute;inset:-5px;background:#fff"></div></div><button aria-label="About this value" data-n="2">i</button>'), '2');
});

test('a tab that is already selected (aria-selected=true) is a reviewed idempotent no-op', () => {
  assert.equal(classifyNoop({ ownAria: 'aria-selected=true', tag: 'button', ownText: 'Active (25)' }), 'SELECTED');
  assert.equal(classifyNoop({ ownAria: 'aria-selected=false', tag: 'button', ownText: 'Deferred (3)' }), 'DEFECT');
});
