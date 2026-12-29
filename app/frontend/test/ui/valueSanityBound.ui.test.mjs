// FX-51 (REQ-448, W18a D50): a value outside 100K-100M is never shown as calculated; a person's own Save of such a number is allowed
// and shows the same note once. (REQ-467 removed the bulk Calculate rows.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { DEFAULTS, PLAN, fakeYearly, calcNowFrom, goTo, openCard, openWizard, withEstimates } from './valueWizardSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const NOTE = /Check this value: \$23\.4K is outside the usual 100K-100M range/;
const text = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ').trim();
const small = (body, calculated = false) => ({ ...fakeYearly(body, { calculated }), total: { unit: 'USD', amount: 23400 } });

function mount({ puts, check }) {
  return (app) => {
    app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
    app.get('/api/showcase', (_req, res) => res.json({}));
    app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
    app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: withEstimates() }));
    app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
    app.post('/api/inspire/value/case-plan', (_req, res) => res.json({ plan: check ? { ...PLAN, value_check: { amount: 23400, low: 100000, high: 100000000 } } : PLAN }));
    app.post('/api/inspire/value/preview', (req, res) => res.json({ yearly: small(req.body) }));
    app.put('/api/inspire/value/answers', (req, res) => {
      puts.push(req.body);
      res.json({ version: 1, yearly: small({ plan: req.body.answers.plan, answers: req.body.answers }, req.body.answers.calculated), disclaimer: 'x' });
    });
  };
}

test('FX-51: a person Save of an out-of-range number is allowed and the dialog shows the note once', async () => {
  const puts = [];
  const { ui, card, page } = await openCard(mount({ puts, check: false }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'save'); // REQ-507: the approval on terms is the one PUT; T-VAL-04: the dialog then closes
    const again = await openWizard(page, card);
    await goTo(again, 'terms');
    await calcNowFrom(again); // the note shows on the page after a save; Accept and save closes the dialog first
    assert.equal(await again.locator('[data-value-range-note]').count(), 1);
    assert.match(await text(again.locator('[data-value-range-note]')), NOTE);
    assert.equal(puts.length, 2);
    assert.equal(puts[0].answers.calculated, true, 'their own Save stays their choice');
  } finally { await ui.close(); }
});

test('REQ-1624: after a save the range note stays visible outside the closed History block', async () => {
  const puts = [];
  const { ui, card, page } = await openCard(mount({ puts, check: false }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'save');
    const again = await openWizard(page, card);
    await goTo(again, 'terms');
    await calcNowFrom(again);
    const note = again.locator('[data-value-range-note]');
    assert.equal(await note.count(), 1);
    assert.equal(await note.isVisible(), true, 'the note is shown without opening anything');
    assert.equal(await again.locator('[data-save-extras] [data-value-range-note]').count(), 0, 'the note is not inside the History fold');
    assert.equal(await again.locator('details[data-save-extras]:not([open])').count() <= 1, true);
  } finally { await ui.close(); }
});

test('REQ-1624: after a save only the history sits in the one closed block, and the range note is outside it', async () => {
  const puts = [];
  const { ui, card, page } = await openCard((app) => {
    app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [{ version: 1, saved_at: '2026-12-01T10:00:00Z', saved_by: 'a@example.com', yearly: { total: { unit: 'USD', amount: 23400 } } }] }));
    mount({ puts, check: false })(app);
  });
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'save');
    const again = await openWizard(page, card);
    await goTo(again, 'terms');
    await calcNowFrom(again);
    const fold = again.locator('details[data-save-extras]');
    assert.equal(await fold.count(), 1, 'one block holds the extras after a save');
    assert.equal(await fold.evaluate((el) => el.open), false, 'the block is closed');
    assert.equal(await fold.locator('summary').innerText(), 'History and notes');
    assert.ok(await fold.locator('[data-history-row]').count() >= 1, 'the history is what the closed block holds');
    assert.equal(await fold.locator('[data-value-range-note]').count(), 0, 'the note is not in the closed block');
    assert.equal(await again.locator('[data-value-range-note]').count(), 1, 'and the note is shown outside it');
  } finally { await ui.close(); }
});
