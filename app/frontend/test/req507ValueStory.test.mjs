// REQ-507 L6 (pure): frontend/src/lib/valueStory.js, the value story approval. A deterministic template writes the headline and 5 lines
// (Today, Data, Change, Return, Ask) from the numbers; an AI polish is kept only if it returns every number unchanged; every parameter is listed
// with its source (Data, You, AI, Public) and an owner; the approval holds only while the parameters are the ones approved. The server stamps
// who approved and when, so the browser never sends approved_by or approved_at.
import test from 'node:test';
import assert from 'node:assert/strict';

const VST = await import('../src/lib/valueStory.js').catch(() => ({}));
const { moneyText } = await import('../src/lib/valueWizard.js');

const PROJECTION = { years: [{ year: 1, low: 240000, likely: 480000, high: 720000 }, { year: 2, low: 480000, likely: 960000, high: 1440000 }, { year: 3, low: 600000, likely: 1200000, high: 1800000 }],
  gross_3y: 2640000, cost_3y: 360000, net_3y: 2280000, roi_3y: 6.33, payback_months: 6, gross_only: false };
const SCOPE = { phrase: 'last 1 year', filters: [{ column: 'order_type', op: '!=', values: ['test'] }], window: { column: 'transaction_time', start: '2025-10-01', end: '2026-09-30' },
  rows_before: 3412880, rows_after: 1198406, first: '2025-10-01', last: '2026-09-30' };
const INPUT = { useCase: 'Flag risky transactions', noun: 'transaction', currency: 'USD', scope: SCOPE, drivers: [{ label: 'Losses avoided' }],
  projection: PROJECTION, economics: { ramp_pct: [40, 80, 100], build_cost: 180000, run_cost_per_year: 60000 } };

const PLAN = { drivers: [{ id: 'risk_avoided', label: 'Losses avoided', asks: [
  { id: 'incidents_per_year', label: 'Incidents a year', kind: 'count', source: 'data', metric: 'records' },
  { id: 'cost_per_incident', label: 'Cost per incident', kind: 'money', source: 'estimate', default: 120 },
  { id: 'reduction_pct', label: 'Reduction', kind: 'pct', source: 'estimate', default: 30 }] }],
  economic_factors: [{ id: 'gdp_growth', label: 'Real GDP growth', likely_pct: 3, min_pct: 1.9, max_pct: 9.1, source: { name: 'IMF', indicator: 'NGDP_RPCH', country: 'USA', fetched_at: '2026-11-23T10:00:00.000Z', url: 'https://www.imf.org/x' } }] };
const ANSWERS = { currency: 'USD', drivers: { risk_avoided: { on: true, inputs: { cost_per_incident: 150, reduction_pct: 30 } } }, economics: INPUT.economics };
const YEARLY = { parts: [{ id: 'risk_avoided', label: 'Losses avoided', inputs: [
  { id: 'incidents_per_year', label: 'Incidents a year', kind: 'count', source: 'data', value: 4000 },
  { id: 'cost_per_incident', label: 'Cost per incident', kind: 'money', source: 'estimate', value: 150 },
  { id: 'reduction_pct', label: 'Reduction', kind: 'pct', source: 'estimate', value: 30 }] }] };

test('L6: the draft is a headline and 5 labelled lines, the same every time for the same numbers', () => {
  const s = VST.storyOf(INPUT);
  assert.deepEqual(s.lines.map((l) => l.label), ['Today', 'Data', 'Change', 'Return', 'Ask']);
  assert.match(s.headline, /Flag risky transactions/);
  assert.match(s.headline, /\$1\.2M a year/);
  assert.match(s.lines[1].text, /1,198,406 of 3,412,880 transactions/);
  assert.match(s.lines[1].text, /1 Oct 2025 to 30 Sep 2026/);
  assert.match(s.lines[2].text, /Losses avoided/);
  assert.match(s.lines[3].text, /\$2\.3M/); // REQ-821b compact figures (was /\$2\.28M/)
  assert.match(s.lines[3].text, /6 months/);
  assert.match(s.lines[4].text, /\$180K/);
  assert.deepEqual(VST.storyOf(INPUT), s);
  assert.equal(typeof s.text, 'string');
  assert.ok(s.text.includes(s.headline) && s.lines.every((l) => s.text.includes(l.text)));
});

test('L6: a gross-only case says gross and invents no payback', () => {
  const s = VST.storyOf({ ...INPUT, economics: { ramp_pct: [40, 80, 100] }, projection: { ...PROJECTION, cost_3y: 0, net_3y: 2640000, roi_3y: null, payback_months: null, gross_only: true } });
  assert.match(s.lines[3].text, /gross/i);
  assert.doesNotMatch(s.text, /payback|pays back/i);
});

test('L6: an AI polish is kept only when it returns every number unchanged', () => {
  assert.deepEqual(VST.numbersIn('Save $1.2M in 6 months (35%) from 1,198,406 rows by 2027.'), ['1.2', '6', '35', '1,198,406', '2027']);
  const draft = 'Save $1.2M in 6 months from 1,198,406 rows.';
  assert.equal(VST.polishOk(draft, 'In 6 months, 1,198,406 rows could save $1.2M.'), true);
  assert.equal(VST.polishOk(draft, 'Save $1.3M in 6 months from 1,198,406 rows.'), false, 'a changed number');
  assert.equal(VST.polishOk(draft, 'Save $1.2M from 1,198,406 rows.'), false, 'a dropped number');
  assert.equal(VST.polishOk(draft, 'Save $1.2M in 6 months from 1,198,406 rows, 99% sure.'), false, 'an added number');
});

test('L6: every parameter is listed once with its source tag: Data from the rows, You when typed, AI when the default is kept, Public for a market series', () => {
  const params = VST.paramsOf(PLAN, ANSWERS, YEARLY);
  const by = Object.fromEntries(params.map((p) => [p.id, p]));
  assert.equal(by.incidents_per_year.source, 'data');
  assert.equal(by.incidents_per_year.value, 4000);
  assert.equal(by.cost_per_incident.source, 'you');
  assert.equal(by.reduction_pct.source, 'ai');
  assert.equal(by.gdp_growth.source, 'public');
  assert.match(by.gdp_growth.note || '', /IMF, NGDP_RPCH, USA/);
  for (const id of ['ramp_pct', 'build_cost', 'run_cost_per_year']) assert.equal(by[id]?.source, 'you', id);
  assert.ok(params.every((p) => 'owner' in p), 'each row can carry an owner');
  assert.equal(new Set(params.map((p) => p.id)).size, params.length);
});

test('L6: the approval holds only while the approved parameters are unchanged; an owner is not a parameter; the browser never stamps who or when', () => {
  const params = VST.paramsOf(PLAN, ANSWERS, YEARLY);
  const story = VST.storyAnswers({ text: 'Story text', params, include_in_docs: true });
  assert.equal(story.text, 'Story text');
  assert.equal(story.include_in_docs, true);
  assert.equal(story.approved, true);
  assert.equal(story.params_hash, VST.paramsHash(params));
  assert.ok(story.approved_by == null && story.approved_at == null, 'the server stamps the approval');
  assert.equal(VST.approvalHolds(story, params), true);
  const owned = params.map((p) => (p.id === 'reduction_pct' ? { ...p, owner: 'Finance' } : p));
  assert.equal(VST.approvalHolds(story, owned), true);
  const changed = params.map((p) => (p.id === 'reduction_pct' ? { ...p, value: 35 } : p));
  assert.equal(VST.approvalHolds(story, changed), false);
  assert.equal(VST.approvalHolds(null, params), false);
});

test('WZ6-A: adjustmentText shows a signed percent or a signed money amount', () => {
  assert.equal(VST.adjustmentText({ how: 'pct', dir: 'up', value: 10 }, 'USD'), '+10%');
  assert.equal(VST.adjustmentText({ how: 'pct', dir: 'down', value: 2.5 }, 'USD'), '\u22123%'); // percents are whole, no decimals (was '\u22122.5%')
  assert.equal(VST.adjustmentText({ how: 'amt', dir: 'down', value: 5000 }, 'USD'), `\u2212${moneyText('USD', 5000)}`);
  assert.equal(VST.adjustmentText({ how: 'amt', dir: 'up', value: 40000 }, 'EUR'), `+${moneyText('EUR', 40000)}`);
});

test('WZ6-B: adjustmentScope names the whole value, a driver label, or the raw id', () => {
  assert.equal(VST.adjustmentScope({ to: 'total' }), 'the whole value');
  assert.equal(VST.adjustmentScope({ to: 'd1' }, [{ id: 'd1', label: 'Churn' }]), 'Churn');
  assert.equal(VST.adjustmentScope({ to: 'zz' }, []), 'zz');
});

const ADJ = [
  { id: 'a1', name: 'New branch network', how: 'pct', dir: 'up', value: 10, to: 'total', why: 'Six branches open in Q2' },
  { id: 'a2', name: 'Lost contract', how: 'amt', dir: 'down', value: 5000, to: 'd1', why: '' },
];

test('WZ6-C: the Change line gains one sentence naming each adjustment, its size, scope and why', () => {
  const s = VST.storyOf({ ...INPUT, drivers: [{ id: 'd1', label: 'Churn' }], adjustments: ADJ });
  const sentence = `You added New branch network (+10%, Six branches open in Q2) and Lost contract (\u2212${moneyText('USD', 5000)} on churn).`;
  assert.deepEqual(s.lines.map((l) => l.label), ['Today', 'Data', 'Change', 'Return', 'Ask']);
  assert.ok(s.lines[2].text.endsWith(sentence), s.lines[2].text);
  assert.ok(s.text.includes(sentence));
});

// Captured by running e4e3cfd54 before the change.
const OLD_STORY = {"headline":"Flag risky transactions could be worth about $1.2M a year at full ramp.","lines":[{"label":"Today","text":"Flag risky transactions is not in place yet, so its value is not captured."},{"label":"Data","text":"go/inspire read 1,198,406 of 3,412,880 transactions, from 1 Oct 2025 to 30 Sep 2026."},{"label":"Change","text":"It changes Losses avoided."},{"label":"Return","text":"About $2.3M net over 3 years after cost, paying back in 6 months."},{"label":"Ask","text":"$180K to build and $60K a year to run."}],"text":"Flag risky transactions could be worth about $1.2M a year at full ramp.\nToday: Flag risky transactions is not in place yet, so its value is not captured.\nData: go/inspire read 1,198,406 of 3,412,880 transactions, from 1 Oct 2025 to 30 Sep 2026.\nChange: It changes Losses avoided.\nReturn: About $2.3M net over 3 years after cost, paying back in 6 months.\nAsk: $180K to build and $60K a year to run."};
const OLD_PARAMS = [{"id":"incidents_per_year","label":"Incidents a year","kind":"count","driver":"risk_avoided","source":"data","value":4000,"owner":""},{"id":"cost_per_incident","label":"Cost per incident","kind":"money","driver":"risk_avoided","source":"you","value":150,"owner":""},{"id":"reduction_pct","label":"Reduction","kind":"pct","driver":"risk_avoided","source":"ai","value":30,"owner":""},{"id":"gdp_growth","label":"Real GDP growth","kind":"pct","source":"public","value":3,"note":"IMF, NGDP_RPCH, USA","owner":""},{"id":"ramp_pct","label":"Share captured each year (%)","kind":"pct","source":"you","value":[40,80,100],"owner":""},{"id":"build_cost","label":"Build cost (one-off)","kind":"money","source":"you","value":180000,"owner":""},{"id":"run_cost_per_year","label":"Run cost per year","kind":"money","source":"you","value":60000,"owner":""}];

test('WZ6-D (REQ-UPG-01): no adjustments gives exactly the story of the previous release', () => {
  assert.deepEqual(VST.storyOf(INPUT), OLD_STORY);
  assert.deepEqual(VST.storyOf({ ...INPUT, adjustments: [] }), OLD_STORY);
});

test('WZ6-E: paramsOf lists each counting adjustment after the factors and before ramp_pct; a change moves the hash', () => {
  const rows = [...ADJ, { id: 'a3', name: '  ', how: 'pct', dir: 'up', value: 3, to: 'total' }, { id: 'a4', name: 'Zero', how: 'amt', dir: 'up', value: 0, to: 'total' }];
  const params = VST.paramsOf(PLAN, { ...ANSWERS, adjustments: rows }, YEARLY);
  const ids = params.map((p) => p.id);
  assert.deepEqual(ids.filter((id) => id.startsWith('adj:')), ['adj:a1', 'adj:a2']);
  assert.deepEqual(ids.slice(ids.indexOf('gdp_growth') + 1, ids.indexOf('ramp_pct')), ['adj:a1', 'adj:a2']);
  assert.deepEqual(params.find((p) => p.id === 'adj:a1'), { id: 'adj:a1', label: 'New branch network', kind: 'pct', source: 'you', adjustment: true, dir: 'up', to: 'total', value: 10, owner: '' });
  const moved = VST.paramsOf(PLAN, { ...ANSWERS, adjustments: [{ ...ADJ[0], value: 12 }, ADJ[1]] }, YEARLY);
  assert.notEqual(VST.paramsHash(moved), VST.paramsHash(VST.paramsOf(PLAN, { ...ANSWERS, adjustments: ADJ }, YEARLY)));
});

test('WZ6-F (REQ-UPG-01): answers with no adjustments give the previous params and hash, so an old approval still holds', () => {
  const params = VST.paramsOf(PLAN, ANSWERS, YEARLY);
  assert.deepEqual(params, OLD_PARAMS);
  assert.equal(VST.paramsHash(params), '7b1ea647');
  assert.equal(VST.approvalHolds({ approved: true, params_hash: '7b1ea647' }, params), true);
  assert.deepEqual(VST.paramsOf(PLAN, { ...ANSWERS, adjustments: [] }, YEARLY), OLD_PARAMS);
});
