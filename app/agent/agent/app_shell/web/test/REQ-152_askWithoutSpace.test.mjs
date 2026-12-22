import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { SRC, bundleEntry, openBundle } from './harness.mjs';

const ENTRY = `
import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import GeniePanel from ${JSON.stringify(join(SRC, 'Genie.jsx'))};
const noop = () => {};
const { app, mode } = window.props;
const genie = { key: 'n01', thread: [], ask: noop, reset: noop, setThread: noop, busy: false, about: null, clearAbout: noop, draft: '', setDraft: noop, mode };
createRoot(document.getElementById('root')).render(h(GeniePanel, { app, genie, page: app.pages[0], pages: app.pages, onPick: noop, onClose: noop }));
`;

const page = (genie) => ({ id: 'n01', title: 'Use case', records: {}, questions: [], genie: { enabled: false, agent: false, title: '', url: '', note: '', ...genie } });
const NO_SPACE_AGENT = { app: { auth: 'sp', genie: null, pages: [page({ agent: true, note: 'The Genie Agent is not ready: it was not built' })] }, mode: { mode: 'agent', note: '' } };
const NO_ANSWER = { app: { auth: 'sp', genie: null, pages: [page({ note: 'No chat model' })] }, mode: { mode: 'off', note: '' } };

let browser;
let tmp;
before(async () => { browser = await chromium.launch(); tmp = mkdtempSync(join(tmpdir(), 'req152-')); });
after(async () => { await browser?.close(); rmSync(tmp, { recursive: true, force: true }); });

const oldRule = () => {
  const file = join(tmp, 'genieAskOldRule.js');
  writeFileSync(file, `import { genieOf } from ${JSON.stringify(join(SRC, 'genieAsk.js'))};\nexport * from ${JSON.stringify(join(SRC, 'genieAsk.js'))};\nexport const genieOn = (app, id) => Boolean(genieOf(app, id).enabled);\n`);
  return { name: 'old-rule', enforce: 'pre', resolveId: (id, importer) => (importer && importer.endsWith('Genie.jsx') && id === './genieAsk.js' ? file : null) };
};

async function ask(bundle, props) {
  const o = await openBundle(browser, bundle, props);
  try {
    const input = o.page.locator('.g-in input');
    await input.waitFor();
    return { off: await input.isDisabled() || /Ask Genie is off/.test(await input.getAttribute('placeholder')), status: await o.page.locator('.g-h small').innerText(), errors: o.errors.filter((e) => !/404|no route/.test(e)) };
  } finally {
    await o.context.close();
  }
}

test('REQ-152 must-keep: the real Ask panel is on for an App agent on a page with no Genie space, and off with neither', async () => {
  const bundle = await bundleEntry(ENTRY);
  const on = await ask(bundle, NO_SPACE_AGENT);
  assert.equal(on.off, false);
  assert.match(on.status, /^Answers about this use case from its data/);
  assert.doesNotMatch(on.status, /Genie Agent/);
  assert.deepEqual(on.errors, []);
  const off = await ask(bundle, NO_ANSWER);
  assert.equal(off.off, true);
  assert.match(off.status, /^Ask is off/);
});

test('REQ-152 must-fail: a Genie.jsx copy that decides by the space flag only is caught by the same check', async () => {
  const bundle = await bundleEntry(ENTRY, [oldRule()]);
  const broken = await ask(bundle, NO_SPACE_AGENT);
  assert.equal(broken.off, true, 'the old rule turns Ask off for an agent with no space');
  assert.match(broken.status, /^Ask is off/);
});
