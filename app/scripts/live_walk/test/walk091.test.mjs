import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk091.mjs';
// Fixture: four builds, two hold an App; ticking Apps hides the others unless `broken` says otherwise.
const page = ({ filter = true, restore = true, chip = 2 } = {}) => `<div data-implement-rail>${['A', 'B', 'C', 'D'].map((n, i) => `<button data-row="${i}" data-app="${i < 2 ? 1 : 0}"><div class="line-clamp-2">UC ${n}</div></button>`).join('')}</div>
${filter ? `<label><input type="checkbox" data-asset-filter="app"> Apps <span>${chip}</span></label>` : ''}
<script>const cb=document.querySelector('[data-asset-filter=app]');cb&&cb.addEventListener('change',()=>document.querySelectorAll('[data-row]').forEach(b=>{b.hidden=cb.checked&&b.dataset.app==='0'}));
${restore ? '' : "cb&&cb.addEventListener('change',()=>{if(!cb.checked)document.querySelectorAll('[data-row]').forEach(b=>{b.hidden=b.dataset.app==='0'})});"}</script>`;
dryRunSuite(test, assert, spec, page(), [
  ['the filter group is missing', page({ filter: false })], ['the chip count disagrees with the list', page({ chip: 3 })], ['untick does not restore the list', page({ restore: false })],
], { showcase: 'x' });
