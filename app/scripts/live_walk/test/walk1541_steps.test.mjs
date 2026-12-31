import test from 'node:test'; import assert from 'node:assert/strict';
import { launch, closeBrowser } from './dryRun.mjs'; import { spec } from '../walk1541.mjs';
const fixture = (n) => `<div><input type="checkbox" aria-label="Select Alpha"><button onclick="openIt()">Edit value</button></div>
<script>let i=0;function render(){document.querySelector('[role=dialog]').innerHTML='<ol aria-label="Steps">'+Array.from({length:${n}},(_,k)=>'<li'+(k===i?' aria-current="step"':'')+'>'+(k+1)+' S'+k+'</li>').join('')+'</ol><h2>Step '+i+' is short</h2>'+(i<${n - 1}?'<button onclick="i++;render()">Next</button>':'')}
function openIt(){const d=document.createElement('div');d.setAttribute('role','dialog');document.body.append(d);render()}</script>`;
const run = async (html) => {
  const page = await (await launch()).newPage(); page.setDefaultTimeout(3000);
  await page.route('http://fixture.test/**', (r) => r.fulfill({ contentType: 'text/html', body: html }));
  await page.goto('http://fixture.test/');
  const a = { session: '1' };
  try { await spec.steps(page, a); return a; } finally { await page.close(); }
};
test.after(closeBrowser);
test('REQ-1541: the walk opens the value wizard from the use case value button and visits every step', async () => {
  const a = await run(fixture(7));
  assert.equal(a.steps.length, 7);
  assert.deepEqual(await spec.expect(null, a), []);
});
test('REQ-1541: a wizard with too few steps fails', async () => {
  const a = await run(fixture(3));
  assert.ok((await spec.expect(null, a)).length > 0);
});
