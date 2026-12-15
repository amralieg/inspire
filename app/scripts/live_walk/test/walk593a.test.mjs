import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk593a.mjs';
const R = 'main.sales.open_t', U = 'main.sales.secret_t';
const pad = '<p>This run read the tables you can read and left out the rest of the scope for you.</p>';
const good = `${pad}<p>${R}</p><p>${U}</p><button>Request Access</button>`;
dryRunSuite(test, assert, spec, good, [
  ['the readable table is not listed', good.replace(`<p>${R}</p>`, '')], ['the unreadable table is not named', good.replace(`<p>${U}</p>`, '')],
  ['there is no Request Access button', good.replace('<button>Request Access</button>', '')],
  ['rows of the unreadable table are shown', `${good}<div data-sample-row>${U} row 1</div>`],
], { session: '1', readable: R, unreadable: U });

// REQ-593a re-walk (walk593l): the real product DOM. The unreadable table sits in a collapsed group of the Permission Required dialog and the button reads "Request access" (run 43789069054402 was red on these two, not on the product).
const dlg = (items, btn = '<button data-request-access="">Request access</button>') => `${pad}<p>${R}</p><div data-permission-dialog=""><h2>Permission Required</h2><div data-request-links=""><p>Also request access on:</p><ul><li data-request-row=""><details><summary>main.sales: ${items.length} items</summary><ul>${items.map((t) => `<li><a href="#">${t}</a></li>`).join('')}</ul></details></li></ul></div>${btn}</div>`;
dryRunSuite(test, assert, spec, dlg([U]), [
  ['the unreadable table is missing from the dialog', dlg([])],
  ['the button is missing', dlg([U], '')],
  ['the readable table is offered for Request Access', dlg([U, R])],
], { session: '1', readable: R, unreadable: U });
