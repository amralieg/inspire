import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walkaud03.mjs';
const T = 'main.sales.secret_t';
const pad = '<p>Run finished with a warning: some data could not be read, so these tables were left out of the catalog.</p>';
dryRunSuite(test, assert, spec, `${pad}<p>${T}</p><button>Request Access</button>`, [
  ['the unreadable table is not named (silent empty)', `${pad}<button>Request Access</button>`], ['no Request Access and no reason', `${pad.replace('could not be read', 'x')}<p>${T}</p>`],
  ['the page is empty', '<p>hi</p>'],
], { session: '1', unreadable: T });
