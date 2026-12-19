// REQ-330: walkask330 opens the Genie panel through the Screen | Genie mode switch (REQ-506 removed the Ask Genie button), never an "Ask Genie about ..." item button.
import test from 'node:test'; import assert from 'node:assert/strict';
import { openGeniePanel } from '../walk330Checks.mjs';
function fakePage({ panelOpen }) {
  const clicks = [];
  let open = panelOpen;
  const loc = (sel) => ({
    count: async () => (sel === 'aside[aria-label="Ask Genie"]' ? (open ? 1 : 0) : 1),
    click: async () => { clicks.push(sel); if (sel === '[data-mode-switch] [data-mode="genie"]') open = true; },
    waitFor: async () => { if (!open) throw new Error('panel never opened'); },
    first() { return this; },
  });
  return { clicks, locator: loc, getByRole: (r, o) => { clicks.push(`role:${o.name}`); return loc('role'); } };
}
test('closed panel opens through the mode switch only', async () => {
  const page = fakePage({ panelOpen: false });
  await openGeniePanel(page, async () => {});
  assert.deepEqual(page.clicks, ['[data-mode-switch] [data-mode="genie"]']);
});
test('an already open panel is left alone', async () => {
  const page = fakePage({ panelOpen: true });
  await openGeniePanel(page, async () => {});
  assert.deepEqual(page.clicks, []);
});
