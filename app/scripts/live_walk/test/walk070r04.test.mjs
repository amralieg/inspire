import test from 'node:test'; import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { openBuildMvp } from '../buildMvp.mjs';
const { chromium } = createRequire(new URL('../../../frontend/package.json', import.meta.url))('playwright');
// REQ-070 R04 (walk070g): the walk must build the use case it is told to, not the first one (a Clustering case on 25 rows blocks Build).
const html = `<p id=a>Group Nations</p><p id=b>Match Duplicates</p><div id=pane></div><script>
for (const [id, t] of [['a', 'Group Nations'], ['b', 'Match Duplicates']]) document.getElementById(id).onclick = () => { document.getElementById('pane').innerHTML = '<button>Start Use Case MVP with Genie</button>'; document.querySelector('#pane button').onclick = () => { window.built = t; }; };
document.body.insertAdjacentHTML('beforeend', '<button>Build MVP</button>');
</script>`;
test('openBuildMvp(page, title) builds the named use case, not the first', async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    for (const [uc, want] of [['Match Duplicates', 'Match Duplicates'], ['Group Nations', 'Group Nations']]) {
      const page = await b.newPage(); await page.setContent(html);
      await openBuildMvp(page, uc);
      assert.equal(await page.evaluate(() => window.built), want);
      await page.close();
    }
  } finally { await b.close(); }
});
