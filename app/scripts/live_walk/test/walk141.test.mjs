// REQ-141: the walk reads the Value at stake dialog that opens over the Build wizard dialog (two dialogs on screen), not the wizard dialog beneath.
import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk141.mjs';
const wizard = '<div role="dialog" style="position:absolute;left:0;top:0;width:1200px;height:700px"><p>Step 4 of 4</p><section data-mvp-value><button>Edit</button></section></div>';
const stake = (inner) => `<div role="dialog" style="position:absolute;left:20px;top:20px;width:1100px;height:600px"><ol aria-label="Money decisions"><li data-money-current><div data-money-part="rule" style="position:relative;height:300px">${inner}</div></li></ol></div>`;
const body = '<div data-money-choices style="position:absolute;left:10px;top:10px;width:300px"><label><input type="radio" style="position:absolute;left:10px">Computed</label><label><input type="radio" style="position:absolute;left:10px;top:30px">Own figure</label></div>'
  + '<div data-money-details style="position:absolute;left:320px;top:10px;width:700px">Currency USD. The amount is the claim total.</div><textarea aria-label="Describe it" style="position:absolute;left:320px;top:120px;width:500px;height:80px"></textarea>';
dryRunSuite(test, assert, spec, wizard + stake(body), [
  ['the Value at stake dialog never opens', wizard],
  ['the details panel is empty', wizard + stake(body.replace('Currency USD. The amount is the claim total.', ''))],
  ['there is no description box', wizard + stake(body.replace(/<textarea.*<\/textarea>/, ''))],
], { session: '1' });
