import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec, TIER_NAMES } from '../walk812.mjs';
const circles = (rs) => rs.map((r, i) => `<circle data-map-bubble="UC${i}" r="${r}"/><text data-map-label="UC${i}" x="${30 + i * 40}" y="40">UC${i}</text>`).join('');
const map = ({ curves = 3, dash = '6 5', names = TIER_NAMES, rs = [8, 14, 20], extra = '' } = {}) => `<section data-value-map><svg width="600" height="300">${Array.from({ length: curves }, () => `<path data-tier-curve d="M0 0" stroke-dasharray="${dash}"/>`).join('')}${names.map((n, i) => `<text x="5" y="${20 + i * 20}">${n}</text>`).join('')}${circles(rs)}${extra}</svg></section>`;
dryRunSuite(test, assert, spec, map(), [
  ['the map is missing', '<p>nothing</p>'], ['a tier curve is missing', map({ curves: 2 })], ['curves are not dashed', map({ dash: '' })],
  ['a tier name is missing', map({ names: TIER_NAMES.slice(1) })], ['bubbles are all one size', map({ rs: [10, 10, 10] })],
  ['a bubble has no label', map({ extra: '<circle data-map-bubble="X" r="30"/>' })],
], { session: '1' });
