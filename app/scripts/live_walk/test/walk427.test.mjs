import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk427.mjs';
const cells = (v) => ['app', 'dashboard', 'lakebase', 'genie'].map((k) => `<span data-asset="${k}">${k}: ${v}</span>`).join('');
const uc = (inner) => `<input type="checkbox" aria-label="Select Uc one"><span>Uc one</span><div data-use-case-assets="N01-U01">${inner}</div>`;
dryRunSuite(test, assert, spec, uc(cells('No')), [
  ['no asset line (reader not opened)', '<input type="checkbox" aria-label="Select Uc one"><span>Uc one</span>'],
  ['a cell is missing', uc(cells('No').replace(/<span data-asset="genie">.*?<\/span>/, ''))],
  ['a cell is not Yes or No', uc(cells('maybe'))],
], { session: '1' });
