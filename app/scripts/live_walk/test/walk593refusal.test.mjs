import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk593refusal.mjs';
// REQ-1122: the grid keeps locked rows behind one "Show ... you cannot read" toggle, so the walk opens it before it looks for the row.
const U = 'main.sales.secret_t', R = 'main.sales.open_t';
const locked = `<tr data-grid-row="${U}"><td>secret_t</td><td>No access · Ask the owner for SELECT</td></tr>`;
const readable = `<table><tr data-grid-row="${R}"><td><input type="checkbox"> open_t</td><td>Accessible</td></tr><tbody id="t"></tbody></table>`;
const toggle = `<button data-grid-locked-toggle onclick="document.getElementById('t').innerHTML=this.dataset.rows" data-rows='${locked}'>Show 1 table you cannot read</button>`;
const good = readable + toggle;
dryRunSuite(test, assert, spec, good, [
  ['the unreadable table is not behind the toggle or anywhere', readable],
  ['the unreadable row reads Accessible', good.replace('No access', 'Accessible')],
], { catalog: 'main', schema: 'sales', unreadable: U, readable: R });
