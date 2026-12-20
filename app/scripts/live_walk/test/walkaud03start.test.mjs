import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walkaud03start.mjs';
const T = 'main.sales.secret_t';
const row = (inner) => `<table><tr data-grid-row="main.sales.ok_t" data-grid-state=""><td><input type="checkbox" aria-label="main.sales.ok_t"></td><td>ok_t</td></tr><tr data-grid-row="${T}" data-grid-state="person"><td>secret_t</td><td>${inner}</td></tr></table>`;
dryRunSuite(test, assert, spec, row('<span>No access</span> · <button aria-label="Request Access">Request</button>'), [
  ['the unreadable table is not a grid row (silent empty)', '<table><tr data-grid-row="main.sales.ok_t"><td><input type="checkbox"></td><td>ok_t</td></tr></table>'],
  ['the row has neither Request Access nor a reason', row('<span>secret_t</span>')],
  ['the unreadable row has a checkbox', row('<input type="checkbox" aria-label="x"><span>No access</span>')],
  ['the page is the Monitor of a run (old premise)', '<p>Run finished with a warning</p><p>main.sales.secret_t</p><button>Request Access</button>'],
], { catalog: 'main', schema: 'sales', unreadable: T });
