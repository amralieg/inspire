import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openCard, openWizard } from './valueWizardSupport.mjs';
import { goTo507, mountReq507 } from './req507Support.mjs';
import disclaimer from '../../../backend/lib/valueDisclaimer.json' with { type: 'json' };

test.after(closeBrowser);

test('REQ-489: the value disclaimer in the terms panel has a warning icon directly above its words and the words are the shared disclaimer', async () => {
  const { ui, card, page } = await openCard(mountReq507({ puts: [] }));
  try {
    const dialog = await openWizard(page, card);
    await goTo507(dialog, 'terms');
    const panel = dialog.locator('[data-accept-terms]');
    await panel.waitFor({ timeout: 15000 });
    const found = await panel.evaluate((el) => {
      const words = el.querySelector('[data-value-disclaimer]');
      const icon = [...el.querySelectorAll('svg[aria-label="Warning"]')].find((i) => i.compareDocumentPosition(words) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (!words || !icon) return { words: !!words, icon: !!icon };
      const a = icon.getBoundingClientRect(); const b = words.getBoundingClientRect();
      return { words: true, icon: true, gap: b.top - a.bottom, text: words.textContent };
    });
    assert.equal(found.words, true, 'the disclaimer words are in the terms panel');
    assert.equal(found.icon, true, 'a warning icon comes before the disclaimer words');
    assert.ok(found.gap >= -1 && found.gap <= 24, `the icon sits next to the words (gap ${found.gap}px)`);
    assert.equal(found.text, disclaimer.full, 'the words are the one shared disclaimer');
  } finally { await ui.close(); }
});
