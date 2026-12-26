// REQ-1541: "too many text in the value wizard, keep the same calculation details but present it better".
// Walks the real dialog in the browser and counts the words each step renders in its question block (question, explainer, example), after the page has settled.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { PLAN, fakeYearly, goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const FACTORS = [
  { id: 'confidence', label: 'Consumer confidence', why: 'Shoppers spend more when they feel secure.', likely_pct: 4, min_pct: -10, max_pct: 15 },
  { id: 'satisfaction', label: 'Customer satisfaction', why: 'Happy customers come back.', likely_pct: 2, min_pct: -5, max_pct: 8 },
];
const FACTOR_PLAN = { ...PLAN, economic_factors: FACTORS };
const BASE = { data: 50, kinds: 42, market: 43, outside: 43, adjustments: 46, economics: 51, story: 42, save: 39 };
const WALK = [['data', 'scope:facts'], ['kinds', 'kinds'], ['market', 'factors'], ['outside', 'macro:offer'],
  ['adjustments', 'adjustments'], ['economics', 'economics:ramp'], ['story', 'story:draft'], ['save', 'terms']];

const mount = (app) => {
  app.post('/api/inspire/value/case-plan', (_req, res) => res.json({ plan: FACTOR_PLAN }));
  app.post('/api/inspire/value/preview', (req, res) => res.json({ yearly: fakeYearly(req.body) }));
  mountWizard({})(app);
};
const renderedWords = (dialog) => dialog.locator('[data-step-question]').first().evaluate((q) => q.parentElement.innerText.split(/\s+/).filter(Boolean).length);

test('REQ-1541 rendered: every wizard step shows at most half the words it showed before in its question block (the kind step is pinned by its own tests, see below)', async () => {
  const run = await openCard(mount);
  try {
    const dialog = await openWizard(run.page, run.card);
    const seen = {};
    for (const [step, marker] of WALK) {
      await goTo(dialog, marker);
      seen[step] = await renderedWords(dialog);
    }
    assert.deepEqual(Object.keys(seen), Object.keys(BASE));
    for (const [step, base] of Object.entries(BASE)) assert.ok(seen[step] > 0 && seen[step] * 2 <= base, `${step}: ${seen[step]} words rendered, ${base} before`);
  } finally { await run.ui.close(); }
});

test('REQ-1541 rendered: the kind step does not render more words than before', async () => {
  const run = await openCard(mount);
  try {
    const dialog = await openWizard(run.page, run.card);
    await goTo(dialog, `driver:${PLAN.drivers[0].id}`);
    const words = await renderedWords(dialog);
    assert.ok(words > 0 && words <= 26, `kind: ${words} words rendered, 26 before`);
  } finally { await run.ui.close(); }
});
