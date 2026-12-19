import test from 'node:test';
import assert from 'node:assert/strict';
import { aiKindsProblem, kindsSeen } from '../aiKindsCheck.mjs';

const bodies = [{ use_cases: [{ id: 'A1', use_case_kind: 'root_cause_agent' }, { id: 'A2', use_case_kind: 'anomaly' }] }];
test('kinds are read from nested use case JSON', () => assert.deepEqual(kindsSeen(bodies), ['anomaly', 'root_cause_agent']));
test('no expectation is never a problem', () => assert.equal(aiKindsProblem(bodies, ''), ''));
test('every expected kind present passes', () => assert.equal(aiKindsProblem(bodies, 'root_cause_agent, anomaly'), ''));
test('a kind that was not proposed fails and is named', () => assert.match(aiKindsProblem(bodies, 'root_cause_agent,outreach_agent'), /not proposed: outreach_agent/));
