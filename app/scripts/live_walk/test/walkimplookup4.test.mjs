// C90 fiximplookup8 (REQ-418): the R03 walk opens the Implement wizard itself, so it must wait for the wizard's own loading note after
// that click. The fixture wizard loads in 5 s, as the live context read (~6 s) does; a walk that reads the wizard 3 s after the click fails.
import test from 'node:test'; import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { checkSpec } from '../rowwalk.mjs';
import { spec } from '../walkimplookup4.mjs';
const { chromium } = createRequire(new URL('../../../frontend/package.json', import.meta.url))('playwright');
const UC = 'Optimize Order Timing Windows';
const page = (loadMs) => `<!doctype html><html><body><div id="root">
<button id="uc">${UC}</button><button id="start">Start Use Case MVP with Genie</button></div>
<script>
const root = document.getElementById('root');
document.getElementById('start').onclick = () => {
  root.innerHTML = '<div data-wizard-loading=""><p>Loading the use case…</p></div><button>Close</button>';
  setTimeout(() => {
    root.innerHTML = '<button aria-label="Change Data it reads in Advanced">Change</button><button>Close</button><div id="data"></div>';
    root.querySelector('[aria-label="Change Data it reads in Advanced"]').onclick = () => {
      document.getElementById('data').innerHTML = '<div data-table=""><span>orders</span><button>Change</button></div>';
      document.querySelector('[data-table] button').onclick = () => {
        document.getElementById('data').innerHTML += '<input aria-label="Search for another table instead of orders"><button id="use">Use this table</button>';
        document.getElementById('use').onclick = () => { document.getElementById('data').innerHTML += "<p data-find-note>You can't read 1 source table; ask the owner for SELECT.</p>"; };
      };
    };
  }, ${loadMs});
};
</script></body></html>`;
async function walk(loadMs) {
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    await p.route('http://fixture.test/**', (r) => r.fulfill({ contentType: 'text/html', body: page(loadMs) }));
    await p.goto('http://fixture.test/');
    const a = { ucname: UC, denied: 'c.s.noread' };
    return { ...(await checkSpec(p, spec, a)), a };
  } finally { await browser.close(); }
}
test('R03 walk waits for the wizard it opened to finish loading (5 s context read)', { timeout: 120000 }, async () => {
  const { failures, a } = await walk(5000);
  assert.deepEqual(failures, [], a.page || '');
  assert.match(a.note, /^You can't read/);
});
