const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const libUrl = pathToFileURL(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'lib', 'useCaseFields.js')).href;
const load = () => import(libUrl);

test('a use case notebook is its stored path, else the first notebook whose name starts with one of its ids', async () => {
  const f = await load();
  const files = ['/out/N01-U010.ipynb', '/out/readme.md', '/out/n01-u01_predict_churn.ipynb', '/out/N01-U01-extra.ipynb'];
  assert.equal(f.notebookPathOf({ id: 'N01-U01', notebook_path: '/stored/nb' }, files), '/stored/nb');
  assert.equal(f.notebookPathOf({ id: 'N01-U01' }, files), '/out/n01-u01_predict_churn.ipynb');
  assert.equal(f.notebookPathOf({ id: 'N01-U010' }, files), '/out/N01-U010.ipynb');
  assert.equal(f.notebookPathOf({ id: 'N01-U0' }, files), '', 'a longer id is not a match for a shorter one');
  assert.equal(f.notebookPathOf({ id: 'N09-U09' }, files), '');
  assert.equal(f.notebookPathOf({ id: 'N01-U01' }, []), '');
  assert.equal(f.notebookPathOf({}, files), '');
  assert.equal(f.notebookPathOf({ id: 'N03-U01', catalog_no: 'N01-U01' }, files), '/out/n01-u01_predict_churn.ipynb');
});

test('a notebook file name finds its use case by stored path or id prefix, never by a partial id', async () => {
  const f = await load();
  const ucs = [{ id: 'N01-U01' }, { id: 'N02-U01', notebook_path: '/x/custom_name.ipynb' }];
  assert.equal(f.findUcForNotebookFilename('N01-U01.ipynb', ucs), ucs[0]);
  assert.equal(f.findUcForNotebookFilename('n01-u01.churn.ipynb', ucs), ucs[0]);
  assert.equal(f.findUcForNotebookFilename('custom_name.ipynb', ucs), ucs[1]);
  assert.equal(f.findUcForNotebookFilename('N01-U011.ipynb', ucs), null);
  assert.equal(f.findUcForNotebookFilename('N01-U01.py', ucs), null);
  assert.equal(f.findUcForNotebookFilename('', ucs), null);
  assert.equal(f.findUcForNotebookFilename('N01-U01.ipynb', []), null);
});

test('scores read the first finite field, and the go/inspire score is the pipeline score, never the priority score', async () => {
  const f = await load();
  assert.equal(f.scoreOf({ a: '', b: 'x', c: '3.5' }, 'a', 'b', 'c'), 3.5);
  assert.equal(f.scoreOf({ a: null }, 'a'), null);
  assert.equal(f.scoreOf(null, 'a'), null);
  assert.equal(f.inspireScoreFromUc({ 'go/inspire Score': 7.4, priority_score: 9.6 }), 7.4, 'the stored score wins over the priority score');
  assert.equal(f.inspireScoreFromUc({ inspire_score: '6', Priority: 10 }), 6);
  assert.equal(f.inspireScoreFromUc({ 'Quality Score': 4, Priority: 7.5 }), 0.65 * 8 + 0.35 * 7.5);
  assert.equal(f.inspireScoreFromUc({ quality_score: 9, priority_score: -4 }), 6.5, 'both inputs are held to 0-10');
  for (const uc of [{ priority_score: '4.2', value_score: '1' }, { value_score: '4', feasibility_score: '2' }, { Priority: '3.5' }, { strategic_alignment: 4 }, { Priority: 'High' }, null]) {
    assert.equal(f.inspireScoreFromUc(uc), null, `${JSON.stringify(uc)} has no go/inspire Score (must-exclude)`);
  }
});

test('the subtitle is the description or short name, never a repeat of the title', async () => {
  const f = await load();
  assert.equal(f.subtitleOfUseCase({ description: '<b>Find</b> churners' }, 'Predict churn'), 'Find churners');
  assert.equal(f.subtitleOfUseCase({ description: 'Predict churn', short_name: 'Churn' }, 'Predict churn'), 'Churn');
  assert.equal(f.subtitleOfUseCase({ short_name: 'Predict churn' }, 'Predict churn'), '');
  assert.equal(f.subtitleOfUseCase(null, 'x'), '');
  assert.equal(f.subtitleOfUseCase({ description: 'Forecast pickups', usecase: 'Cut idle time' }, 'Forecast pickups'), 'Cut idle time',
    'a description that repeats the title falls through to the business title');
  assert.equal(f.subtitleOfUseCase({ description: 'forecast PICKUPS' }, 'Forecast pickups'), '', 'a repeat in other letter case is still a repeat');
  assert.equal(f.subtitleOfUseCase({ description: '<i></i>', short_name: 'Cut idle time' }, 'Forecast pickups'), 'Cut idle time');
});

test('the card title and the subtitle under it come from one place, so the search reads what the card shows', async () => {
  const f = await load();
  const live = { Name: 'Forecast pickups', description: 'Forecast pickups', usecase: 'Cut idle time', short_name: 'Cut idle time' };
  assert.deepEqual(f.cardTitlesOfUseCase(live), { title: 'Forecast pickups', subtitle: 'Cut idle time' });
  assert.deepEqual(f.cardTitlesOfUseCase({ use_case_name: '<b>Spot</b>   fraud', description: 'Flag risky cards' }), { title: 'Spot fraud', subtitle: 'Flag risky cards' });
  assert.deepEqual(f.cardTitlesOfUseCase({ Name: '' }, 2), { title: 'Use Case 3', subtitle: '' });
  assert.deepEqual(f.cardTitlesOfUseCase(null), { title: 'Use Case 1', subtitle: '' });
  assert.equal(f.nameOfUseCase({ name: 'Top 10 zones' }), 'Top 10 zones');
  assert.equal(f.nameOfUseCase({}), '');
});

test('cleaning display text drops emoji and pictographs but keeps every digit, #, * and %', async () => {
  const f = await load();
  assert.equal(f.displayCleanText('Top 10 Zones by 2024 Revenue'), 'Top 10 Zones by 2024 Revenue');
  assert.equal(f.displayCleanText('Reduce cost by 15% in Q3'), 'Reduce cost by 15% in Q3');
  assert.equal(f.displayCleanText('Rank #1 * priority'), 'Rank #1 * priority');
  assert.equal(f.displayCleanText('Taxi 🚕 audit ✅ done ©'), 'Taxi audit done');
  assert.equal(f.displayCleanText('Step 1\uFE0F\u20E3 then <b>2</b>'), 'Step 1 then 2');
  assert.equal(f.displayCleanText('👩\u200D💻 team'), 'team');
  assert.equal(f.displayCleanText(null), '');
});

test('priority pills use theme tokens, brand red only for the top tiers', async () => {
  const f = await load();
  assert.match(f.priorityPillClass('Ultra High'), /text-db-red-fg/);
  assert.match(f.priorityPillClass('Very High'), /text-db-red-fg/);
  assert.match(f.priorityPillClass('High'), /text-error-fg/);
  assert.match(f.priorityPillClass('Medium'), /text-warning-fg/);
  for (const p of ['Low', 'Very Low', '', null]) {
    assert.equal(f.priorityPillClass(p), 'text-text-secondary bg-bg border-border');
  }
  for (const p of ['Ultra High', 'High', 'Medium', 'Low']) {
    assert.doesNotMatch(f.priorityPillClass(p), /(^|\s)text-(success|warning|error)(\s|$)/);
  }
});

test('favorites load from the fingerprint key, migrate only fingerprint legacy keys, and survive broken storage', async () => {
  const f = await load();
  const store = (data) => ({ getItem: (k) => (k in data ? data[k] : null) });
  assert.deepEqual(f.loadFavoritesMap(store({ [f.FAVORITES_STORAGE_KEY]: '{"fp:1":true}' })), { 'fp:1': true });
  assert.deepEqual(f.loadFavoritesMap(store({ inspire_favorites: '{"fp:2":true,"N01-U01":true,"fp:3":false}' })), { 'fp:2': true });
  assert.deepEqual(f.loadFavoritesMap(store({ [f.FAVORITES_STORAGE_KEY]: '{bad' })), {});
  assert.deepEqual(f.loadFavoritesMap({ getItem: () => { throw new Error('denied'); } }), {});
  const key = f.favoriteKeyOf({ _domain: 'Customer', Name: 'Predict churn' });
  assert.match(key, /^fp:[0-9a-f]{8}$/);
  assert.equal(f.favoriteKeyOf({ _domain: ' customer ', Name: 'PREDICT  churn' }), key);
  assert.equal(f.favoriteKeyOf({ _domain: 'Customer' }), '');
});

test('the favorites count holds only the use cases still marked as favorites', async () => {
  const f = await load();
  assert.equal(f.favoriteCount({ a: true, b: false, c: 1, d: 0 }), 2);
  assert.equal(f.favoriteCount({}), 0);
  assert.equal(f.favoriteCount(null), 0);
});

test('the tracking id prefers id, then No', async () => {
  const f = await load();
  assert.equal(f.trackingIdOf({ id: ' N01-U01 ', No: 'X' }), 'N01-U01');
  assert.equal(f.trackingIdOf({ No: 7 }), '7');
  assert.equal(f.trackingIdOf(null), '');
});

test('a field reads its display key, falls back to the tracking-table column when that is blank, and survives a missing use case', async () => {
  const f = await load();
  assert.equal(f.fieldOf({ Statement: 'Display', statement: 'Tracking' }, 'Statement', 'statement'), 'Display');
  assert.equal(f.fieldOf({ statement: 'Tracking' }, 'Statement', 'statement'), 'Tracking');
  assert.equal(f.fieldOf({ Statement: '  ', statement: 'Tracking' }, 'Statement', 'statement'), 'Tracking');
  assert.deepEqual(f.fieldOf({ KPIs: [], kpis: [{ name: 'k' }] }, 'KPIs', 'kpis'), [{ name: 'k' }]);
  assert.equal(f.fieldOf({ Quality: 0, quality: 'High' }, 'Quality', 'quality'), 0, 'a zero is a value, not blank');
  assert.equal(f.fieldOf(null, 'Statement', 'statement'), undefined);
  assert.equal(f.fieldOf('text', 'Statement', 'statement'), undefined);
  assert.equal(f.beneficiaryFromUc({ beneficiary: ' Retention team ' }), 'Retention team');
  assert.equal(f.sponsorFromUc({ Sponsor: '', sponsor: 'CFO' }), 'CFO');
  assert.equal(f.sponsorFromUc(undefined), '');
  assert.equal(f.isBlankField('  '), true);
  assert.equal(f.isBlankField(false), false);
});

test('High priority is one rule: the priority tier on the pills (High or above), with a numeric priority read as the tier of its go/inspire Score', async () => {
  const f = await load();
  assert.equal(f.HIGH_PRIORITY_MIN_INSPIRE_SCORE, 3.5);
  assert.deepEqual([f.INSPIRE_QUALITY_WEIGHT, f.INSPIRE_PRIORITY_WEIGHT], [0.65, 0.35]);
  assert.equal('inspireScoreOutOfFive' in f, false, 'one go/inspire Score helper');
  const list = [
    { 'go/inspire Score': 7 }, { inspire_score: '6' }, { 'go/inspire Score': 5.9, priority_score: 9.5 },
    { Priority: 'Ultra High', Quality: 'Very High' }, { priority_score: 8, value_score: 5, feasibility_score: 5 },
    { 'Quality Score': 4, Priority: 7.5 }, { 'Quality Score': 2, Priority: 3.5 },
  ];
  assert.equal(f.computeHighPriorityCount(list), 3, 'the Ultra High tier counts; a 6.0, a priority score alone and the top third do not (must-exclude)');
  assert.deepEqual(f.HIGH_PRIORITY_TIERS, ['Ultra High', 'Very High', 'High']);
  assert.equal(f.isHighPriority({ Priority: 'Medium', 'go/inspire Score': 9.5 }), false, 'a Medium tier is not high priority whatever its score (must-exclude)');
  assert.equal(f.isHighPriority({ Priority: 'High', inspire_score: '1' }), true, 'a High tier is high priority whatever its score');
  assert.equal(f.isHighPriority({ priority: 'Very High' }), true);
  assert.equal(f.isHighPriority({ Priority: 9.3, 'go/inspire Score': 9.34 }), true, 'a numeric priority is not a tier, so the go/inspire Score decides');
  assert.equal(f.isHighPriority({ Priority: 9.3, 'go/inspire Score': 5.9 }), false);
  const pills = [{ Priority: 'Ultra High', inspire_score: '2' }, { Priority: 'Ultra High', inspire_score: '3' }, { Priority: 'Low', inspire_score: '9' }];
  assert.equal(f.computeHighPriorityCount(pills), 2, 'the tile never reads 0 beside Ultra High pills');
  assert.equal(f.computeHighPriorityCount([]), 0);
  assert.equal(f.computeHighPriorityCount(null), 0);
  assert.equal('isHighPriorityUseCase' in f || 'HIGH_PRIORITY_MIN_SCORE' in f, false, 'no second rule');
});

test('a numeric priority reads as the tier the pipeline gives its score, so the priority pills, filter and tier sort work on real runs', async () => {
  const f = await load();
  const tierOf = (score) => f.priorityTierOf({ Priority: score, 'go/inspire Score': score });
  assert.deepEqual([9.3, 9.0, 8.99, 8.0, 7.0, 6.99, 6.0, 5.0, 4.99, 4.0, 3.0, 2.99, 0].map(tierOf),
    ['Ultra High', 'Ultra High', 'Very High', 'Very High', 'High', 'Medium', 'Medium', 'Medium', 'Low', 'Low', 'Very Low', 'Ultra Low', 'Ultra Low']);
  assert.equal(f.isHighPriority({ Priority: 6.0, 'go/inspire Score': 6.0 }), false, 'a 6.0 use case is not in High (must-exclude)');
  assert.equal(f.isHighPriority({ Priority: '6.99', inspire_score: '6.99' }), false, 'just under the High band is not in High (must-exclude)');
  assert.equal(f.isHighPriority({ Priority: 7.0, 'go/inspire Score': 7.0 }), true);
  assert.equal(f.priorityTierOf({ Priority: 'Medium', 'go/inspire Score': 9.5 }), 'Medium', 'a tier label is kept as written');
  assert.equal(f.priorityTierOf({ 'Quality Score': 4, Priority: 7.5 }), 'High', 'no stored score: the go/inspire Score from quality and priority decides');
  assert.equal(f.priorityTierOf({ priority_score: 8 }), '', 'a priority score alone has no go/inspire Score and no tier (must-exclude)');
  assert.equal(f.priorityTierOf(null), '');
  assert.equal(f.priorityTierOf({}), '');
  const ranked = [{ 'go/inspire Score': 6 }, { 'go/inspire Score': 9.3 }, {}, { 'go/inspire Score': 7.5 }]
    .sort((a, b) => f.priorityRank(f.priorityTierOf(a)) - f.priorityRank(f.priorityTierOf(b)));
  assert.deepEqual(ranked.map((uc) => uc['go/inspire Score']), [9.3, 7.5, 6, undefined], 'Sort: Priority tier orders numeric runs by their tier, no tier last');
  assert.deepEqual(f.PRIORITY_BANDS.map(([, tier]) => tier), f.PRIORITY_ORDER, 'one band per tier, in tier order');
});

test('the priority bands are the pipeline quality-label bands, and the Start page counts High priority from the same floor', () => {
  const fs = require('node:fs');
  const nb = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'agent', 'agent', 'dbx_inspire_ai_agent.ipynb'), 'utf8'));
  const source = nb.cells.map((c) => [].concat(c.source).join('')).join('\n');
  const rule = /\*\*QUALITY LABEL\*\*[^\n]*/.exec(source);
  assert.ok(rule, 'the pipeline states its label bands');
  const bands = [...rule[0].matchAll(/(\d+(?:\.\d+)?)\s*[–-]\s*\d+(?:\.\d+)?\s*=\s*"([^"]+)"/g)].map((m) => [Number(m[1]), m[2]]);
  return load().then((f) => {
    assert.deepEqual(f.PRIORITY_BANDS.slice(0, -1), bands.slice(0, -1), 'every floor matches the pipeline');
    assert.equal(f.PRIORITY_BANDS.at(-1)[1], bands.at(-1)[1]);
    const backend = require('../lib/reviewFigures');
    assert.equal(backend.HIGH_PRIORITY_MIN_INSPIRE_SCORE, f.HIGH_PRIORITY_MIN_INSPIRE_SCORE, 'Start and Review count High priority from one floor');
    assert.match(backend.HIGH_PRIORITY_SQL, />= 3\.5$/);
  });
});

test('Review shows the Best of Best, High Priority and Avg go/inspire score tiles and the Feedback panel even when no use case meets the bar', () => {
  const fs = require('node:fs');
  // The tiles moved from pages/ResultsPage.jsx to components/results/ResultsBusiness.jsx (REQ-444); the must-exclude reads both.
  const business = fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', 'src', 'components', 'results', 'ResultsBusiness.jsx'), 'utf8');
  const page = fs.readFileSync(path.join(__dirname, '..', '..', 'frontend', 'src', 'pages', 'ResultsPage.jsx'), 'utf8') + business;
  assert.equal(/!noneMeetsBar && <StatCard|!noneMeetsBar && <InsightsGrid|\{!noneMeetsBar && \(\s*<StatCard/.test(page), false, 'no tile or panel hidden by the bar (must-exclude)');
  assert.match(business, /label="High Priority"[\s\S]{0,120}renderValue=\{noneMeetsBar \? 'n\/a' : undefined\}/, 'High Priority claims no count when none meets the bar');
});

test('a reason from an older run reads in plain words, with every internal check code taken out (must-exclude)', async () => {
  const f = await load();
  assert.equal(f.plainReason('hard veto on gate Analytical Depth (D9)'), 'hard veto on gate Analytical Depth');
  assert.equal(f.plainReason('failed the decision readiness check (Q5): Q5_T4_NO_MEASURABLE_OUTCOME'), 'failed the decision readiness check');
  assert.equal(f.plainReason('did not pass: red team review (red_team), business value score (score:business_value), value tier (value_tier)'),
    'did not pass: red team review, business value score, value tier');
  assert.equal(f.plainReason('fatal flaws: no decision changed (NO_DECISION_CHANGED): The output only reports'), 'fatal flaws: no decision changed: The output only reports');
  assert.equal(f.plainReason('flagged by Q3_R22_MOSTLY_NULL_SIGNAL:amount, Q5_R19_GENERIC_TITLE'), 'flagged by a quality check');
  assert.equal(f.plainReason('scored Low, below the Good bar'), 'scored Low, below the Good bar');
  assert.equal(f.plainReason('the data shows no signal: History covers 2.4 weeks (of daily totals)'), 'the data shows no signal: History covers 2.4 weeks (of daily totals)');
  assert.equal(f.plainReason(null), '');
  const uc = { meets_quality_bar: false, below_bar_reason: 'failed the decision readiness check (Q5): Q5_T4_ONE_OFF' };
  assert.equal(f.belowBarReasonOf(uc), 'failed the decision readiness check');
  assert.equal(f.belowBarLabelFromUseCase(uc), 'failed the decision readiness check');
  assert.doesNotMatch(f.belowBarLabelFromUseCase({ meets_quality_bar: false, fallback_reason: 'hard veto on gate Analytical Depth (D9)' }), /D9/);
});

test('the run cards rank the use cases that meet the bar first, then by go/inspire Score, never by priority tier alone (must-exclude)', async () => {
  const f = await load();
  const ucs = [
    { Name: 'Below high', inspire_score: 8.4, elite_status: 'FALLBACK_BELOW_BAR', meets_quality_bar: 'N', Priority: 'Ultra High' },
    { Name: 'Meets low', inspire_score: 6.1, meets_quality_bar: 'Y', Priority: 'Medium' },
    { Name: 'Meets high', inspire_score: 7.9, meets_quality_bar: 'Y', Priority: 'High' },
    { Name: 'Below low', inspire_score: 5, meets_quality_bar: 'N', Priority: 'Ultra High' },
    { Name: 'Unscored', meets_quality_bar: 'Y' },
  ];
  assert.deepEqual([...ucs].sort(f.compareUseCaseRank).map((u) => u.Name), ['Meets high', 'Meets low', 'Unscored', 'Below high', 'Below low']);
  const page = require('node:fs').readFileSync(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'pages', 'ChoosePage.jsx'), 'utf8');
  assert.equal((page.match(/\.sort\(compareUseCaseRank\)/g) || []).length, 2);
  assert.doesNotMatch(page, /priorityTierIndex/);
});

test('RC11K5-K11-02 / K15b-01: the rename pencil needs canManage, and every demo refusal goes through one helper', async () => {
  const fs = require('node:fs');
  const page = fs.readFileSync(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'pages', 'ResultsPage.jsx'), 'utf8');
  assert.match(page, /onRename: canManage && inspireDb/, 'a person without CAN MANAGE gets no rename pencil');
  assert.equal((page.match(/setDemoRefusal\(readOnlyReason\(true\)\)/g) || []).length, 1, 'one helper sets the demo refusal');
});
