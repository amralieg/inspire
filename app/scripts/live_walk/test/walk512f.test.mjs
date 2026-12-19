import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec, ordered } from '../walk512f.mjs';
// A fixture list: the Docs head sorts by the docs flag on click (mode: 'good' = made first then reversed, 'none' = never sorts, 'same' = always made first).
const page = (mode = 'good', rows = [0, 1, 0, 1, 1]) => `<button data-sort-head="docs">Docs</button><div id="l">${rows.map((m) => `<div data-use-case-row>${m ? '<span data-docs-made>Docs made</span>' : ''}</div>`).join('')}</div>
<script>let n=0;const l=document.getElementById('l');document.querySelector('[data-sort-head=docs]').onclick=()=>{n++;if('${mode}'==='none')return;const r=[...l.children];const k=(e)=>e.querySelector('[data-docs-made]')?1:0;const asc=('${mode}'==='same')?false:n%2===0;r.sort((a,b)=>asc?k(a)-k(b):k(b)-k(a));r.forEach((e)=>l.appendChild(e));};</script>`;
test('ordered: made rows first / last', () => {
  assert.equal(ordered([true, true, false], 'first'), true); assert.equal(ordered([true, false, true], 'first'), false);
  assert.equal(ordered([false, true, true], 'last'), true); assert.equal(ordered([true, false], 'last'), false);
});
dryRunSuite(test, assert, spec, page(), [
  ['the Docs head is missing', '<p>no list</p>'], ['the click does not sort', page('none')], ['the second click does not reverse', page('same')],
  ['no row has docs made', page('good', [0, 0, 0])], ['every row has docs made', page('good', [1, 1])],
], { session: '1' });
test('journey_docs.mjs can skip the Overall docs so only one use case has docs (precondition of the REQ-512f walk)', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../journey_docs.mjs', import.meta.url), 'utf8');
  assert.match(src, /!a\['read-only'\] && !a\['skip-overall'\]\) await generate\(c1, 'D02_overall'/);
});
