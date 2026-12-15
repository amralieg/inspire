import test from 'node:test'; import assert from 'node:assert/strict';
import { spec } from '../walkrecords0.mjs';
// C86-VALUE-RECORDS0: the "Open the demo" button lives on the Start page (#/start), never on the landing page.
test('without --session the walk opens the Start page, where Open the demo is', () => { assert.equal(spec.route({}), '/#/start'); });
test('with --session the walk opens that run review page', () => { assert.equal(spec.route({ session: '42' }), '/#/review/42'); });
