// REQ-766 (spec_2): a Match card's badge says "Inspire Match Score" with the 0-10 number; a Discover card still says "Inspire Score".
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-766: Match results show go/inspire Match Score 0-10', async () => {
  const ui = await openUi('badge');
  try {
    const match = ui.page.locator('[data-badge="match"]');
    await until(async () => (await match.count()) === 1, 'the badge shows');
    const m = await match.innerText();
    assert.match(m, /go\/inspire Match Score/i);
    assert.match(m, /\b7\b/);
    const d = await ui.page.locator('[data-badge="discover"]').innerText();
    assert.match(d, /go\/inspire/i);
    assert.doesNotMatch(d, /Match/i);
  } finally { await ui.close(); }
});
