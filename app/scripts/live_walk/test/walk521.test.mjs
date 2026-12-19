import test from 'node:test';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk521.mjs';
const open = '<tr data-grid-row="a" data-grid-state="ok"><td><input type="checkbox" aria-label="a"></td><td>Accessible</td></tr>';
const locked = '<tr data-grid-row="b" data-grid-state="person"><td>b</td><td>No access · <button aria-label="Request Access">Request</button></td></tr>';
const page = (...r) => `<table>${r.join('')}</table>`;
const good = page(open, locked);
dryRunSuite(test, (await import('node:assert/strict')).default, spec, good, [
  ['no unreadable row is listed', page(open)],
  ['the unreadable row has no Request Access button', page(open, locked.replace(/<button.*<\/button>/, ''))],
  ['the unreadable row can be ticked', page(open, locked.replace('<td>b</td>', '<td><input type="checkbox"></td>'))],
  ['the unreadable row is not marked No access', page(open, locked.replace('No access', 'Accessible'))],
  ['a readable row shows Request Access', page(open.replace('Accessible', '<button aria-label="Request Access">Request</button>'), locked)],
  ['no rows at all', '<table></table>'],
]);
