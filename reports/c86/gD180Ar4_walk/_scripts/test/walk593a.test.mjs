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
