import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ROWS = ['D-147', 'D-180A', 'D-AGENT', 'D-C1', 'D-COV-1A', 'D-EXEC-5A', 'D-FIRSTREAD', 'D-FIT', 'D-GENIE322', 'D-KEEP', 'D-KEYLIKE', 'D-LABEL209', 'D-LIVE', 'D-NESTGROUP', 'D-OWNSCHEMA', 'D-PATCH-6A', 'D-SL-14', 'D-SL-9A', 'D-UPDATED', 'D-WHERE', 'D-c20-02', 'D-c20-03', 'D-uae-02', 'D-uae-03', 'REQ-005', 'REQ-009', 'REQ-012', 'REQ-013', 'REQ-014', 'REQ-015', 'REQ-016', 'REQ-017', 'REQ-018', 'REQ-021', 'REQ-023', 'REQ-026', 'REQ-036', 'REQ-040', 'REQ-041', 'REQ-042', 'REQ-047', 'REQ-049', 'REQ-050', 'REQ-051', 'REQ-052', 'REQ-055', 'REQ-056', 'REQ-059', 'REQ-060b', 'REQ-061', 'REQ-063', 'REQ-068', 'REQ-076', 'REQ-078/096/451-status_(FX-34b)', 'REQ-081'];
const src = readFileSync(new URL('../walknewwalk4.mjs', import.meta.url), 'utf8');

test('walknewwalk4 has one step per row id', () => {
  const ids = [...src.matchAll(/^step\('([^']+)'/gm)].map((m) => m[1]);
  assert.deepEqual([...ids].sort(), [...ROWS].sort());
  assert.equal(new Set(ids).size, ids.length);
});

import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dryRunSuite } from './dryRun.mjs';
import { SPECS, xlsxRows, newLines, BARE_APP } from '../walknewwalk4Specs.mjs';

process.env.WALK_AGENT_MS = '1500'; process.env.WALK_SETTLE_MS = '100';
const S = (id) => SPECS[id];
const run = (id, good, bads, a = {}) => dryRunSuite(test, assert, S(id), good, bads, a);
const m = (h) => `<main>${h}</main>`;

run('D-147', m('<p>0 flagged</p><b data-kpi-value>0</b><b data-kpi-value>0</b><table><tbody><tr><td>r</td></tr></tbody></table>'), [
  ['a KPI is not 0', m('<p>0 flagged</p><b data-kpi-value>0</b><b data-kpi-value>4</b><table><tbody><tr><td>r</td></tr></tbody></table>')],
  ['no KPI tiles', m('<p>0 flagged</p><table><tbody><tr><td>r</td></tr></tbody></table>')],
  ['the flagged line is missing', m('<b data-kpi-value>0</b><table><tbody><tr><td>r</td></tr></tbody></table>')],
  ['the empty-state text shows', m('<p>0 flagged</p><p>No matching records found</p><b data-kpi-value>0</b><table><tbody><tr><td>r</td></tr></tbody></table>')],
  ['no records are listed', m('<p>0 flagged</p><b data-kpi-value>0</b>')]]);

run('D-180A', '<div data-data-filters>Data Filters: orders, customers</div>', [['the metric view is listed', '<div data-data-filters>Data Filters: orders, mv_sales</div>'], ['Data Filters never opened', '<p>Review: orders</p>']], { metricView: 'mv_sales', stage: 'filters' });
run('D-180A', '<ul data-use-case-tables><li>orders</li></ul>', [['the metric view is in the tables', '<ul data-use-case-tables><li>mv_sales</li></ul>'], ['no tables list is open', '<p>Review body mentions orders</p>']], { metricView: 'mv_sales', stage: 'tables' });

const agent = ({ label = true, echo = false, value = true, why = true, graph = true, email = true, names = true } = {}) => `${label ? '<div>Agentic app</div>' : ''}<div id=log></div><textarea></textarea><script>
const t=document.querySelector('textarea');t.addEventListener('keydown',e=>{if(e.key!=='Enter')return;e.preventDefault();const q=t.value;const d=document.createElement('div');d.textContent=q;log.appendChild(d);t.value='';if(${echo})return;const r=document.createElement('div');let a='Okay.';
if(/act on first/.test(q))a='Act on the renewals first${value ? ': $2M is at stake' : ''}${why ? ' because delay loses the account, so act now' : ''}, within this use case.';
else if(/outlier/.test(q)){a='${graph ? 'These outlier accounts sit far from peers.' : 'Nothing to show.'}';if(${graph})r.innerHTML='<svg width=40 height=40><rect width=40 height=40></rect></svg>';}
else if(/email/.test(q))a='${email ? 'Subject: Renewal risk. Dear owner, please review the flagged accounts today and confirm the plan.' : 'ok'}';
else if(/first names/.test(q))a='${names ? 'Maria, Omar, Chen and Priya' : 'I cannot do that'}';
r.append(a);log.appendChild(r)});</script>`;
run('D-AGENT', agent(), [['the agent only echoes the question', agent({ echo: true })], ['the label is missing', agent({ label: false })], ['no value at stake', agent({ value: false })], ['no why to act', agent({ why: false })], ['no outlier graph', agent({ graph: false })], ['no drafted email', agent({ email: false })], ['no first names', agent({ names: false })]]);
test('newLines drops the question echo and unchanged lines', () => assert.deepEqual(newLines('a\nb', 'a\nb\nWhat now?\nAnswer', 'What now?'), ['Answer']));

const c1 = (max) => `<div>Data Filters</div><input placeholder="Contoso Retail"><p>2 to 6 words</p><script>const i=document.querySelector('input');i.addEventListener('input',()=>{const n=i.value.trim().split(/\\s+/).filter(Boolean).length;i.setAttribute('aria-invalid',n>${max}?'true':'false')})</script>`;
run('D-C1', c1(6), [['the 7-word label is accepted (only a static hint)', '<div>Data Filters</div><input placeholder="Contoso Retail"><p>2 to 6 words</p>'], ['the 6-word label is rejected', c1(5)], ['Data Filters are missing', c1(6).replace('Data Filters', 'Other')]]);

run('D-COV-1A', '<ul><li>orders primary transactional</li><li>customers context master</li></ul>', [['the roles are not shown', '<ul><li>orders</li><li>customers</li></ul>'], ['the master table is dropped', '<ul><li>orders primary</li></ul>'], ['the fact table is only context', '<ul><li>orders context</li><li>customers context master</li></ul>']], { fact: 'orders', master: 'customers' });

const ex = (sql, copy = true) => `<details data-permission-advanced><summary>Advanced</summary><pre data-permission-statements>${sql}</pre></details>${copy ? '<button data-permission-copy>Copy</button>' : ''}`;
run('D-EXEC-5A', ex('GRANT SELECT ON SCHEMA c.s TO x'), [['the dialog SQL is per table', ex('GRANT SELECT ON TABLE c.s.t TO x')], ['there is no Copy button', ex('GRANT SELECT ON SCHEMA c.s TO x', false)], ['the automatic grants are schema wide', ex('GRANT SELECT ON SCHEMA c.s TO x'), { applied: 'GRANT SELECT ON SCHEMA c.s TO x' }], ['no automatic grant ran', ex('GRANT SELECT ON SCHEMA c.s TO x'), { applied: '' }]], { applied: 'GRANT SELECT ON TABLE c.s.t TO x; GRANT USE SCHEMA ON SCHEMA c.s TO x' });

const keep = (o = {}) => `<div>Live v1</div><div>${o.side ?? 'Side build v2'}</div><a href="https://a.test/x">Open App</a>${o.two === false ? '' : '<a href="https://a-v2.test/x">Open App</a>'}<button onclick="d.setAttribute('role','dialog');d.textContent='${o.dlg ?? 'Remove swaps the views and moves the grants in one step'}'">Remove</button><div id=d></div>`;
const kA = { oldPublished: 'App published 10:00', oldNow: 'Data refreshed 9 App published 10:00' };
run('D-KEEP', keep(), [['only one App link', keep({ two: false })], ['no side marker', keep({ side: 'Build v2' })], ['remove does not swap and grant', keep({ dlg: 'Delete the build' })], ['the old App was swapped', keep(), { oldNow: 'App published 11:30' }]], kA);

run('D-LABEL209', '<p>Agentic App ready. Open the Agentic App link.</p>', [['a bare App shows', '<p>Agentic App ready. Open your App now.</p>'], ['Agentic App never shows', '<p>Ready</p>']]);
test('BARE_APP leaves Agentic App and App URL alone', () => { assert.equal('Agentic App, App URL, Genie App'.match(BARE_APP), null); assert.equal('Open App'.match(BARE_APP).length, 1); });

run('D-LIVE', '<p>Live version v3</p><p>Side build v4</p>', [['the live card does not match what the App serves', '<p>Live version v3</p><p>Side build v4</p>', { served: 2 }], ['no side build is marked', '<p>Live version v3</p><p>Sidebar v4</p>'], ['the side build is older', '<p>Live version v3</p><p>Side build v2</p>']], { served: 3 });

run('D-NESTGROUP', '<div data-grouping-chosen>region, country</div>', [['refused as one value', '<div data-grouping-chosen>region, country</div><p>country has only one value</p>'], ['the finer column is dropped', '<div data-grouping-chosen>region</div>'], ['no grouping is shown', '<p>Review</p>']], { finer: 'country' });

const P = { health: 200, launchStatus: 200, sessionId: 's1', monitor: 'Use Case Generation running' };
run('D-PATCH-6A', '<p>installed</p>', [['the install is down', '<p>x</p>', { health: 502 }], ['a schema error shows', '<p>x</p>', { monitor: 'INSPIRE_SCHEMA is not set' }], ['Discover did not launch', '<p>x</p>', { launchStatus: 500, sessionId: '' }], ['the model call is refused', '<p>x</p>', { monitor: 'Claude endpoint 403 denied' }], ['the run shows no model stage', '<p>x</p>', { monitor: '' }]], P);

const r = (s, sc = ['a.js']) => ({ status: s, scripts: sc });
run('D-SL-14', '<p>x</p>', [['no Open App link', '<p>x</p>', { link: '' }], ['the link points to another App', '<p>x</p>', { link: 'https://y/app' }], ['user 2 is refused', '<p>x</p>', { r2: r(403) }], ['users are served different builds', '<p>x</p>', { r2: r(200, ['b.js']) }]], { link: 'https://x/app/#/a', builtUrl: 'https://x/app', r1: r(200), r2: r(200) });

run('D-SL-9A', '<div data-permission-dialog><ul><li>SELECT on c.s.t1</li></ul></div>', [['a held grant is listed', '<div data-permission-dialog><ul><li>SELECT on c.s.t1</li><li>SELECT on c.s.t2</li></ul></div>'], ['a missing grant is not listed', '<div data-permission-dialog><ul><li>USE CATALOG c</li></ul></div>']], { missing: ['t1'], present: ['t2'] });

const where = ({ listBefore = false, gainsAlert = true, emptyMsg = true, join = true } = {}) => `${join ? '<label><input type=radio name=m id=j aria-label="Join an existing App">Join</label>' : ''}<label><input type=radio name=m id=g aria-label="Gains">Gains</label><button id=n>Next</button><div id=o>${listBefore ? '<div data-apps-list></div>' : ''}</div><script>
const j=document.getElementById('j');if(j)j.onclick=()=>{o.innerHTML='<div data-apps-list>${emptyMsg ? 'No App can be joined' : ''}</div>'};
n.onclick=()=>{if(document.getElementById('g').checked&&${gainsAlert}){const a=document.createElement('div');a.setAttribute('role','alert');a.textContent='Choose a sign, plus or minus, for Gains';document.body.appendChild(a)}}</script>`;
run('D-WHERE', where(), [['the list shows before the pick', where({ listBefore: true })], ['an empty list vanishes without a reason', where({ emptyMsg: false })], ['Gains without sign is accepted', where({ gainsAlert: false })], ['no join choice', where({ join: false })]]);

const tourFx = '<div data-tour-step>Welcome</div>';
run('D-c20-02', tourFx, [['the label text is stored, not the setting', tourFx, { stored: { x: 'Show me around' } }], ['another help mode is stored', tourFx, { stored: { db_help_mode: 'quiet' } }], ['no tour starts', '<p>x</p>']], { stored: { db_help_mode: 'guide' } });

const G = { G: 'Region', wizard: ['Region'], review: ['By Region'], top: ['Region'], work: ['Region'] };
run('REQ-012', '<p>x</p>', [['the wizard choice differs', '<p>x</p>', { wizard: ['Country'] }], ['Work has no chip', '<p>x</p>', { work: [] }], ['Work chip differs from Top chip', '<p>x</p>', { work: ['Region (all)'] }]], G);

const meas = (o = {}) => `<div role=tablist><button role=tab>Measurement</button></div><div role=tabpanel>${o.how === false ? '' : '<p>How to measure: weekly count</p>'}${o.target === false ? '' : '<label>Target <input name=target></label>'}${o.calc === false ? '' : '<p>Calculated as the sum of flagged records</p>'}</div>`;
run('REQ-013', meas(), [['how to measure is missing (tab label only)', meas({ how: false })], ['no target field', meas({ target: false })], ['no calculation', meas({ calc: false })], ['no panel', '<div role=tablist><button role=tab>How to measure</button></div>']]);

const T = ['Click Start to open the side panel, then choose an option.', 'Pick the data you want, then review your choices.'];
run('REQ-014', '<p>x</p>', [['no stops', '<p>x</p>', { stops: [] }], ['a stop has no next action', '<p>x</p>', { stops: [T[0], 'Pick the data you want.'] }], ['a stop has no action', '<p>x</p>', { stops: [T[0], 'The weather is fine, then rest.'] }], ['the side panel is never explained', '<p>x</p>', { stops: ['Click Start, then choose an option.'] }], ['jargon shows', '<p>x</p>', { stops: [...T, 'Click GRANT then go.'] }]], { stops: T });

const help = (opens) => `<button data-section-help onclick="${opens ? "document.body.insertAdjacentHTML('beforeend','<div data-tour-step>t</div>')" : ''}">?</button>`;
run('REQ-015', help(true), [['the section has no help icon', '<p>x</p>'], ['the icon opens no tour', help(false)]], { hash: '#/work' });

run('REQ-018', '<p>x</p>', [['no stops', '<p>x</p>', { stops: [] }], ['jargon', '<p>x</p>', { stops: ['Click Start to begin, then track it. PERMISSION_DENIED'] }], ['no tracking guidance', '<p>x</p>', { stops: ['Click Start to begin.'] }], ['no start guidance', '<p>x</p>', { stops: ['Click New and track the result.'] }], ['a stop says nothing to do', '<p>x</p>', { stops: ['Click Start to begin and track it.', 'Welcome aboard.'] }]], { surface: 'start', stops: ['Click Start to begin and track it here.'] });

const dm = (o = {}) => `<div data-data-management><button id=c>Columns</button><div id=p></div></div><script>c.onclick=()=>{p.innerHTML='<label><input type=checkbox id=k>col_a</label><ul id=l></ul><button id=n>Next</button>';k.onchange=()=>{l.innerHTML=k.checked&&${o.leftOut !== false}?'<li data-left-out-column=x>col_a</li>':''};n.onclick=()=>{p.innerHTML=${o.row === false ? "'<p>done</p>'" : "'<p>Row filter: pick rows</p>'"}}}</script>`;
run('REQ-021', dm(), [['ticking does not update the leave-out list', dm({ leftOut: false })], ['no row filter follows the column step', dm({ row: false })], ['no column filter', '<div data-data-management><p>x</p></div>']]);

const mg = (o = {}) => `<div id=t></div><button id=m>Merge</button><script>let rows=['a','b','c'];const mark=${o.mark !== false};function r(){t.innerHTML=rows.map(x=>'<div data-row'+(x.includes('+')&&mark?' data-merged':'')+'><input type=checkbox>'+x+(x.includes('+')?'<button class=u>Unmerge</button>':'')+'</div>').join('');document.querySelectorAll('.u').forEach(b=>b.onclick=e=>{e.stopPropagation();rows=${o.restore === false ? "['a']" : "['a','b','c']"};r()})}r();m.onclick=()=>{${o.merge === false ? '' : "rows=['a+b','c'];"}r()}</script>`;
run('REQ-052', mg(), [['Merge does nothing', mg({ merge: false })], ['Unmerge does not restore', mg({ restore: false })], ['the group row is not marked', mg({ mark: false })]]);

const U = { u1: [{ owner: 'u1', id: 1 }], u2: [{ owner: 'u2', id: 2 }], user1: 'u1', user2: 'u2', field: 'owner', text: '' };
run('REQ-060b', '<p>x</p>', [['user 2 sees user 1 rows', '<p>x</p>', { u2: [{ owner: 'u1', id: 1 }, { owner: 'u2', id: 2 }] }], ['a user sees nothing', '<p>x</p>', { u1: [] }], ['the Delta fallback shows', '<p>x</p>', { text: 'Delta-only fallback' }], ['the two users get identical rows (different from their own)', '<p>x</p>', { u2: [{ owner: 'u1', id: 1 }] }]], U);

run('REQ-061', m('<p>Gap: 12 to go</p><p>Saved</p>'), [['the gap line did not change', m('<p>Gap: 40 to go</p><p>Saved</p>')], ['the save hit a 502', m('<p>Gap: 12 to go</p><p>Saved</p>'), { bad: [502] }], ['no saved confirmation', m('<p>Gap: 12 to go</p>')]], { before: 'Gap: 40 to go', bad: [] });

const sh = (rows) => ({ sheets: [rows] });
run('REQ-076', '<p>x</p>', [['values are empty', '<p>x</p>', sh([['Pillar', 'Goal', 'Objective'], ['', '', '']])], ['a level column is missing', '<p>x</p>', sh([['Pillar', 'Goal'], ['P', 'G']])], ['no workbook sheets', '<p>x</p>', { sheets: [] }], ['one column holds all levels', '<p>x</p>', sh([['Pillar Goal Objective'], ['P G O']])]], sh([['Use case', 'Pillar', 'Goal', 'Objective'], ['x', 'P1', 'G1', 'O1']]));
test('xlsxRows reads cells of a real zip workbook', () => {
  const dir = mkdtempSync(join(tmpdir(), 'xt-')); const f = join(dir, 'w.xlsx');
  execFileSync('python3', ['-I', '-c', `import zipfile,sys
z=zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_DEFLATED)
z.writestr('xl/sharedStrings.xml','<sst><si><t>Pillar</t></si><si><t>Goal</t></si><si><t>P1</t></si></sst>')
z.writestr('xl/worksheets/sheet1.xml','<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="s"><v>2</v></c><c r="C2"><v>7</v></c></row></sheetData></worksheet>')
z.close()`, f]);
  assert.deepEqual(xlsxRows(readFileSync(f)), [[['Pillar', 'Goal'], ['P1', '', '7']]]);
});

run('REQ-078/096/451-status_(FX-34b)', '<p>Saved 40 hours, risk reduced</p>', [['no saved kind', '<p>40 hours, risk reduced</p>'], ['only money kinds', '<p>Saved $40</p>']], { stage: 'value' });
run('REQ-078/096/451-status_(FX-34b)', '<p>3 MVPs built</p>', [['no MVP count', '<p>MVPs built</p>']], { stage: 'surface', surface: 'Review' });

const fc = (o = {}) => `<main>${o.chart === false ? '<svg width=16 height=16><path d="M0 0"/></svg>' : '<svg width=300 height=150><path d="M0 0L10 10"/><rect width=5 height=5></rect><circle r=3></circle><line></line></svg>'}${o.panel === false ? '' : '<section><h2>Forecast review</h2></section>'}${o.err ? '<p>Something went wrong</p>' : ''}</main>`;
run('REQ-081', fc(), [['only an icon svg shows', fc({ chart: false })], ['no forecast review panel', fc({ panel: false })], ['an error shows', fc({ err: true })]]);
