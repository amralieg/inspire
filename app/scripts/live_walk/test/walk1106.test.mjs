import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk1106.mjs';
const good = '<input placeholder="Ask about the data in this use case"><table><thead><tr><th>Region</th><th>Total</th></tr></thead><tbody><tr><td>North</td><td>5</td></tr></tbody></table>';
dryRunSuite(test, assert, spec, good, [
  ['the ask box is missing', good.replace(/<input[^>]*>/, '')], ['there is no answer table', good.replace(/<table>.*<\/table>/, '')],
  ['the table has no rows', good.replace(/<tbody>.*<\/tbody>/, '<tbody></tbody>')], ['a header shows prompt text', good.replace('Region', 'System prompt')],
  ['two tables are shown', good + good],
], { question: 'total by region' });
