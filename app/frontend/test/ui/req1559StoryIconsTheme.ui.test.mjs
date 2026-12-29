import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, lowContrast, setDark, shot } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const themed = (page) => page.evaluate(() => {
  const probe = (cls, prop) => { const el = document.createElement('div'); el.className = cls; document.body.appendChild(el); const v = getComputedStyle(el)[prop]; el.remove(); return v; };
  const summary = document.querySelector('[data-story-summary]');
  const icons = (el) => [...el.querySelectorAll('svg')].filter((s) => s.classList.contains('lucide') || /lucide/.test(s.getAttribute('class') || ''));
  return {
    bigIcons: icons(summary.querySelector('[data-story-big]').parentElement).length,
    tileIcons: [...summary.querySelectorAll('[data-story-tile]')].map((t) => [t.getAttribute('data-story-tile'), icons(t.querySelector('p')).length]),
    bigColor: getComputedStyle(summary.querySelector('[data-story-big]')).color,
    primary: probe('text-text-primary', 'color'),
    iconColor: getComputedStyle(icons(summary)[0]).color,
    secondary: probe('text-text-secondary', 'color'),
    tileBorder: getComputedStyle(summary.querySelector('[data-story-tile]')).borderTopColor,
    border: probe('border border-border', 'borderTopColor'),
  };
});

test('REQ-1559: the story page big number and its three tiles carry app (lucide) icons and the theme colours in light and dark', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'story:draft');
    await dialog.locator('[data-story-summary]').waitFor();
    const seen = {};
    for (const dark of [false, true]) {
      await setDark(page, dark);
      const t = await themed(page);
      seen[dark] = t;
      assert.equal(t.bigIcons, 1, `dark=${dark}: the big number has an icon`);
      assert.deepEqual(t.tileIcons, [['payback', 1], ['profit', 1], ['trust', 1]], `dark=${dark}: each tile has an icon`);
      assert.equal(t.bigColor, t.primary, `dark=${dark}: the big number uses the theme text colour`);
      assert.equal(t.iconColor, t.secondary, `dark=${dark}: the icons use the theme secondary text colour`);
      assert.equal(t.tileBorder, t.border, `dark=${dark}: the tiles use the theme border colour`);
      const { checked, low } = await lowContrast(page, ['[data-story-summary]']);
      assert.ok(checked > 0 && low.length === 0, `dark=${dark}: low contrast ${low}`);
      await shot(page, `req1559-story-${dark ? 'dark' : 'light'}`);
    }
    assert.notEqual(seen.false.bigColor, seen.true.bigColor, 'the page follows the theme: its text colour changes between light and dark');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
