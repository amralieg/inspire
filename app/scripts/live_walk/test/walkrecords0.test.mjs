import test from 'node:test'; import assert from 'node:assert/strict';
import { spec, rowLabels } from '../walkrecords0.mjs';
// C86-VALUE-RECORDS0: the "Open the demo" button lives on the Start page (#/start), never on the landing page.
test('without --session the walk opens the Start page, where Open the demo is', () => { assert.equal(spec.route({}), '/#/start'); });
test('with --session the walk opens that run review page', () => { assert.equal(spec.route({ session: '42' }), '/#/review/42'); });
// C86-VALUE-RECORDS0: the header "Select all" checkbox is not a use case row; walking it matched no row and the click timed out.
test('rowLabels drops the header Select all checkbox', () => { assert.deepEqual(rowLabels(['Select all', 'Select A', 'Select B']), ['Select A', 'Select B']); });
