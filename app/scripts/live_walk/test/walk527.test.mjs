import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite, expectOn } from './dryRun.mjs'; import { spec, MAX_STOPS, withOnboard } from '../walk527.mjs';
// Fixture App: a Make it yours dialog of 3 questions, then a tour of N stops, then a Settings group of 3 selects.
const page = ({ questions = 3, stops = 3, group = true, extra = '' } = {}) => `
<div id=app><p>Signals to decide: open the next record, review the figures and decide what to do with each item in the list below today.</p><button data-tour="settings" onclick="document.getElementById('menu').hidden=false">Me</button><div id=menu hidden><button role=menuitem onclick="document.getElementById('g').hidden=false">Settings</button></div>
<div id=g hidden>${group ? `<div data-group="make_it_yours"><select></select><select></select><select></select></div>` : ''}</div></div>
<div data-onboarding id=onb><div role=dialog aria-label="Make it yours"><span class=onb-n id=n>1 / ${questions}</span><div data-onb-q=x><button role=radio>a</button><button role=radio>b</button></div><button data-onb-next onclick="q()">Continue</button></div></div>
<div data-tour-on=s id=tour hidden><button data-tour-next id=tn onclick="t()">Next</button></div>
<script>let i=1,s=1;const Q=${questions},S=${stops};
function q(){ if(i===Q){document.getElementById('onb').remove();document.getElementById('tour').hidden=false;document.getElementById('tn').textContent=S===1?'Done':'Next';return;} i++;document.getElementById('n').textContent=i+' / '+Q; }
function t(){ if(s===S){document.getElementById('tour').remove();return;} s++; if(s===S)document.getElementById('tn').textContent='Done'; }
</script>${extra}`;
const a = { genapp: 'https://x' };
dryRunSuite(test, assert, spec, page(), [
  ['only 2 questions are asked', page({ questions: 2 })], ['the tour has 6 stops', page({ stops: MAX_STOPS + 1 })],
  ['Settings has no Make it yours group', page({ group: false })], ['defect text shows', page({ extra: '<p>Traceback here</p>' })],
  ['the page scrolls sideways', page({ extra: '<div style="width:3000px;height:5px"></div>' })],
], a);
test('REQ-543: a tour of exactly 5 stops passes', async () => { assert.deepEqual(await expectOn(spec, page({ stops: 5 }), a), []); });
test('REQ-543: the walk URL lets the tour open in an automated browser', () => { const u = new URL(withOnboard('https://x/app/#/home')); assert.equal(u.searchParams.get('onboard'), '1'); assert.equal(u.searchParams.get('tour'), 'auto'); });
test('REQ-543: a tour wrapper with only fixed children (zero box, as in the generated App) still counts as started', async () => {
  const fixed = page({ stops: 3 }).replace('<div data-tour-on=s id=tour hidden><button', '<div data-tour-on=s id=tour hidden><button style="position:fixed;top:0;left:0"');
  assert.deepEqual(await expectOn(spec, fixed.replace('id=tour hidden>', 'id=tour hidden style="width:0;height:0">'), a), []);
});
