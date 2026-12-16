import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite, expectOn } from './dryRun.mjs'; import { spec } from '../walk634.mjs';
const text = '<h1>Signals to decide</h1><p>Open the next record, review the figures, and decide what to do with each item in the list below today.</p>';
const rows = '<ul><li>a</li><li>b</li><li>c</li><li>d</li></ul>';
const good = `${text}${rows}<a href="#x">Work</a>`;
dryRunSuite(test, assert, spec, good, [
  ['the page is empty', '<p>hi</p>'], ['an error text is shown', good.replace('today', 'Traceback today')], ['it shows NaN values', good.replace('the figures', 'the NaN figures')],
  ['no records or charts show', `${text}<a href="#x">Work</a>`], ['it scrolls sideways', `${good}<div style="width:3000px;height:5px"></div>`], ['nothing to click', `${text}${rows}`],
  ['it shows an empty-state text', `${good}<p>No records yet</p>`],
], { genapp: 'https://x' });
// C93-GENAPP-ROWS0: a Genie-first App hides its rows until Screen is selected; the spec must switch (fails without openScreen in expect).
const genieFirst = `${text}<button data-mode="screen" aria-pressed="false" onclick="document.getElementById('r').style.display='block';this.setAttribute('aria-pressed','true')">Screen</button><div id="r" style="display:none">${rows}</div>`;
test('REQ-634: Genie-first App passes once the spec switches to Screen', async () => { assert.deepEqual(await expectOn(spec, genieFirst, { genapp: 'https://x' }), []); });
