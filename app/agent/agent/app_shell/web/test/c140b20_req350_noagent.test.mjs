import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalHash, SECTIONS } from '../src/links.js';

const pages = [{ id: 'loss', title: 'Loss' }];
const open = (rail, hash) => canonicalHash(hash, { pages, sectionsOf: () => rail, landingOf: () => '' });

test('REQ-350, D-NOAGENT must-fail: a rail that plants an Agent section is caught, the deep link stays on Agent', () => {
  const planted = [...SECTIONS, 'agent'];
  assert.equal(open(planted, '#/loss/agent'), null, 'the planted rail keeps #/loss/agent');
  assert.ok(planted.includes('agent'));
});

test('REQ-350, D-NOAGENT must-keep: the real section list names no Agent, and a deep link to Agent opens the dashboard', () => {
  assert.equal(SECTIONS.includes('agent'), false);
  assert.equal(open(SECTIONS, '#/loss/agent'), '#/loss/dashboard');
  assert.equal(open(SECTIONS, '#/loss/work'), null);
});
