// W64 (REQ-806): the key Start, Review, Value and wizard flows re-run on Firefox and WebKit, plus 200% browser zoom at 1280 (a 640 x 400 CSS viewport).
// INSPIRE_UI_ENGINE (uiSupport.mjs) picks the engine of each child run; an engine that cannot start here is a named skip, never a pass.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { firefox, webkit } from 'playwright';
import { HARNESS_USE_CASE, GROUPING_PROFILE } from './implementFixtures.js';
import { REVIEW_STATE } from './reviewFixtures.js';
import { closeBrowser, openUi, profileAt, POLICIED_SOURCE } from './uiSupport.mjs';

test.after(closeBrowser);

const FLOWS = ['d00StartValue.ui.test.mjs', 'c33WizC2Review.ui.test.mjs', 'valueWizard.ui.test.mjs'];
const ENGINES = { firefox, webkit };

async function startable(engine) {
  try { await (await ENGINES[engine].launch()).close(); return null; } catch (e) { return String(e.message).split('\n').find((l) => /\.so|missing|Executable/.test(l))?.trim() || 'cannot launch'; }
}

for (const engine of Object.keys(ENGINES)) {
  test(`${engine}: Start value, Review and the Value wizard flows pass`, { timeout: 900000 }, async (t) => {
    const why = await startable(engine);
    if (why) return t.skip(`${engine} cannot start here: ${why}`);
    const run = spawnSync(process.execPath, ['--test', '--test-global-setup=test/ui/prebundle.mjs', ...FLOWS.map((f) => `test/ui/${f}`)], { env: { ...process.env, NODE_TEST_CONTEXT: undefined, INSPIRE_UI_ENGINE: engine }, encoding: 'utf8', timeout: 800000 });
    assert.equal(run.status, 0, `${engine}: ${(run.stdout || '').split('\n').filter((l) => /^not ok|^# fail|✖/.test(l)).join('\n') || run.stderr}`);
  });
}

// 200% zoom at 1280 wide leaves 640 CSS px: no screen may scroll sideways, and every dialog button stays inside the window.
const ME = { me: { userName: 'owner@example.com', displayName: 'Owner' }, policies: POLICIED_SOURCE };
const SCREENS = {
  'Build wizard': () => openUi('wizard', { ...ME, useCase: HARNESS_USE_CASE }, '', { init: profileAt([], GROUPING_PROFILE) }),
  'Review (Results)': () => openUi('results', REVIEW_STATE),
};
for (const [name, open] of Object.entries(SCREENS)) {
  test(`200% zoom at 1280: ${name} has no sideways scroll`, async () => {
    const ui = await open();
    try {
      await ui.page.setViewportSize({ width: 640, height: 400 });
      await ui.page.waitForTimeout(500);
      const { scroll, inner } = await ui.page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, inner: window.innerWidth }));
      assert.ok(scroll <= inner, `${name}: page is ${scroll}px wide in a ${inner}px window`);
      const dialog = ui.page.locator('[role="dialog"]');
      if (await dialog.count()) {
        const edge = await dialog.first().evaluate((d) => ({ right: d.getBoundingClientRect().right, over: d.scrollWidth - d.clientWidth }));
        assert.ok(edge.right <= 640 && edge.over <= 1, `${name}: dialog right edge ${edge.right}, overflow ${edge.over}`);
      }
    } finally { await ui.close(); }
  });
}

test('INSPIRE_UI_ENGINE picks the engine every ui test runs on (a run on Firefox is not Chromium in disguise)', async () => {
  const ui = await openUi('results', REVIEW_STATE);
  try {
    assert.equal(ui.page.context().browser().browserType().name(), process.env.INSPIRE_UI_ENGINE || 'chromium');
  } finally { await ui.close(); }
});
