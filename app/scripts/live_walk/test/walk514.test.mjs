import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec } from '../walk514.mjs';
const page = ({ card = '<span>App with Genie</span>', boxes = ['Dashboard', 'Alert'], extra = '' } = {}) => `<div data-choice="outputs"><div data-output="app">${card}</div>${boxes.map((b) => `<div data-output="${b.toLowerCase()}"><label><input type="checkbox" aria-label="${b}">${b}</label></div>`).join('')}${extra}</div>`;
dryRunSuite(test, assert, spec, page(), [
  ['the card is missing', '<p>nothing</p>'],
  ['the card has a checkbox', page({ card: '<span>App with Genie</span><input type="checkbox" aria-label="App">' })],
  ['the card is named App only', page({ card: '<span>App</span>' })],
  ['a Genie Agent toggle is offered', page({ boxes: ['Dashboard', 'Alert', 'Genie Agent'] })],
  ['Alert is missing', page({ boxes: ['Dashboard'] })],
  ['the notebook is offered', page({ extra: '<div data-output="notebook"></div>' })],
], { session: '1' });
