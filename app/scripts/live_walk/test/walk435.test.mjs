import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec, PARTS, problemsOf, hasPart, findRow } from '../walk435.mjs';
// REQ-435: the walk reads the Kinds page of the wizard (the old "Value that is not in your data" section is gone), so a state with all five Kinds passes.
const good = { kinds: [...PARTS, 'Brand perception'], editVisible: true, panelButtons: ['Keep', 'Let me add manually', 'Recalculate'], boxAfterCalc: '$5,000', boxAfterEdit: '$123,456', editVisibleAfter: true };
dryRunSuite(test, assert, spec, '<p>box</p>', [
  ['a value part is missing from the Kinds', '<p/>', { state: { ...good, kinds: PARTS.slice(1) } }],
  ['no Kinds were listed', '<p/>', { state: { ...good, kinds: [] } }],
  ['no Edit value button', '<p/>', { state: { ...good, editVisible: false } }],
  ['the manual number is not shown', '<p/>', { state: { ...good, boxAfterEdit: '$5,000' } }],
  ['the box is not re-editable after the edit', '<p/>', { state: { ...good, editVisibleAfter: false } }],
], { session: '1', uc: 'x', state: good });
test('REQ-435: problemsOf is empty for a good state', () => assert.deepEqual(problemsOf(good), []));
// REQ-435 fail-first (q435fr2 live run 1120047901570000): after the detail drawer opens, a page-wide first "Calculate value" button is a covered row
// button and the click times out; the walk must press its own row's button and never open the drawer first.
import { createRequire } from 'node:module';
const { chromium } = createRequire(new URL('../../../frontend/package.json', import.meta.url))('playwright');
test('REQ-435: steps click the chosen use case row button, not the first one on the page', async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const p = await b.newPage(); p.setDefaultTimeout(2000);
    await p.setContent(`<div id="r1"><input type="checkbox" aria-label="Select Other"><button disabled>Calculate value</button><button>Build MVP</button></div>
      <div id="r2"><input type="checkbox" aria-label="Select Mine"><span>Mine</span><button id="c">Calculate value</button><button>Build MVP</button></div>`);
    await p.evaluate(() => { document.getElementById('c').onclick = () => { window.__clicked = true; throw new Error('stop'); }; });
    await spec.steps(p, { uc: 'Mine', out: '/tmp' }).catch(() => {});
    assert.equal(await p.evaluate(() => window.__clicked === true), true);
  } finally { await b.close(); }
});
// REQ-435 fail-first (q435fr3 live run 852763610027885): Next changes the dialog text at once and the Kinds page renders later; the walk pressed Next again
// in between, skipped Kinds and never read the five parts. The walk must wait for the Kinds page before it presses Next again.
test('REQ-435: steps wait for the Kinds page and never press Next past it', async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const p = await b.newPage(); p.setDefaultTimeout(2000);
    await p.setContent(`<div><input type="checkbox" aria-label="Select Mine"><button id="c">Calculate value</button><button>Build MVP</button></div>`);
    await p.evaluate(() => {
      document.getElementById('c').onclick = () => {
        const d = document.createElement('div'); d.setAttribute('role', 'dialog');
        d.innerHTML = '<ol aria-label="Steps"><li>Data</li></ol><div id="body">data</div><button id="n">Next</button>'; document.body.append(d);
        let stage = 0; const n = d.querySelector('#n'), body = d.querySelector('#body');
        n.onclick = () => {
          stage++;
          if (stage === 1) { body.textContent = 'Counting'; setTimeout(() => { body.innerHTML = '<div data-wizard-page="kinds"><input type="checkbox" aria-label="Include Time saved" checked><input type="checkbox" aria-label="Include Cost cut"></div>'; }, 1500); }
          else { if (!document.querySelector('[data-wizard-page=kinds]')) window.__over = true; body.innerHTML = '<button>Accept and save</button>'; n.remove(); }
        };
      };
    });
    const a = { uc: 'Mine', out: '/tmp' };
    await spec.steps(p, a).catch(() => {});
    assert.equal(await p.evaluate(() => window.__over === true), false);
    assert.deepEqual(a.state.kinds, ['Time saved', 'Cost cut']);
  } finally { await b.close(); }
});
// REQ-435 fail-first (q435fr5 live run 532463493962154): the App labels the time-saved kind with the use case ("Analyst time saved answering routine order
// questions"), so the walk reported "Time saved" missing; and Accept and save is disabled until the terms box is ticked, so its click timed out.
test('REQ-435: a use-case-tailored kind label still counts as its part', () => {
  const kinds = ['Analyst time saved answering routine order questions', 'People productivity', 'Revenue uplift', 'Cost cut', 'Risk avoided', 'Brand perception'];
  assert.equal(hasPart(kinds, 'Time saved'), true);
  assert.deepEqual(problemsOf({ ...good, kinds }), []);
  assert.equal(hasPart(['Brand perception'], 'Time saved'), false);
});
test('REQ-435: steps tick the terms box before Accept and save', async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const p = await b.newPage(); p.setDefaultTimeout(2000);
    await p.setContent(`<div><input type="checkbox" aria-label="Select Mine"><button id="c">Calculate value</button><button>Build MVP</button></div>`);
    await p.evaluate(() => {
      document.getElementById('c').onclick = () => {
        const d = document.createElement('div'); d.setAttribute('role', 'dialog');
        d.innerHTML = '<ol aria-label="Steps"><li>Data</li></ol><div data-wizard-page="kinds"><input type="checkbox" aria-label="Include Analyst time saved answering orders" checked><input type="checkbox" aria-label="Include Cost cut"></div><label><input type="checkbox" data-value-accept>accept</label><button id="a" disabled>Accept and save</button>';
        document.body.append(d);
        const t = d.querySelector('[data-value-accept]'), a = d.querySelector('#a');
        t.onchange = () => { a.disabled = !t.checked; };
        a.onclick = () => { window.__saved = true; };
      };
    });
    await spec.steps(p, { uc: 'Mine', out: '/tmp' }).catch(() => {});
    assert.equal(await p.evaluate(() => window.__saved === true), true);
  } finally { await b.close(); }
});
// REQ-435 fail-first (q435fr6 live run 1022642980583102): the Edit value panel keeps Save disabled until By whom and Reason are filled, so the walk's Save click timed out.
test('REQ-435: steps fill By whom and Reason before Save in the Edit value panel', async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const p = await b.newPage(); p.setDefaultTimeout(2000);
    await p.setContent(`<div id="row"><input type="checkbox" aria-label="Select Mine"><span data-value-amount>$5</span><button id="c">Calculate value</button><button>Build MVP</button></div>`);
    await p.evaluate(() => {
      document.getElementById('c').onclick = () => {
        const w = document.createElement('div'); w.setAttribute('role', 'dialog');
        w.innerHTML = '<ol aria-label="Steps"><li>Data</li></ol><div data-wizard-page="kinds"><input type="checkbox" aria-label="Include Time saved" checked><input type="checkbox" aria-label="Include Cost cut"></div><button id="a">Accept and save</button>';
        document.body.append(w);
        w.querySelector('#a').onclick = () => {
          w.remove();
          const e = document.createElement('button'); e.setAttribute('data-value-edit', ''); e.textContent = 'Edit value'; document.getElementById('row').append(e);
          e.onclick = () => {
            const d = document.createElement('div'); d.setAttribute('role', 'dialog'); d.setAttribute('data-value-edit-panel', '');
            d.innerHTML = '<button id="m">Let me add manually</button>'; document.body.append(d);
            d.querySelector('#m').onclick = () => {
              d.innerHTML = '<label>Number<input type="number"></label><label>By whom<input type="text"></label><label>Reason<input type="text"></label><button id="s" disabled>Save</button>';
              const ins = [...d.querySelectorAll('input')], sv = d.querySelector('#s');
              ins.forEach((i) => { i.oninput = () => { sv.disabled = !ins.every((x) => x.value.trim()); }; });
              sv.onclick = () => { window.__saved = true; };
            };
          };
        };
      };
    });
    await spec.steps(p, { uc: 'Mine', out: '/tmp' }).catch(() => {});
    assert.equal(await p.evaluate(() => window.__saved === true), true);
  } finally { await b.close(); }
});

// REQ-435 fail-first (hz18r3, live run 400905358281639): the App tailors every kind label ("Revenue protected on high-risk orders" is Revenue uplift), so the walk finds a part by its data-driver-id.
test('REQ-435: tailored labels that name no part still count when the driver ids are all there', () => {
  const kinds = ['Manager triage time saved', 'People productivity', 'Revenue protected on high-risk orders', 'Cost cut', 'Late shipments avoided', 'Brand perception'];
  const kindIds = ['time_saved', 'productivity', 'revenue_uplift', 'cost_cut', 'risk_avoided', 'brand', 'external'];
  assert.deepEqual(problemsOf({ ...good, kinds, kindIds }), []);
  assert.ok(problemsOf({ ...good, kinds, kindIds: kindIds.filter((i) => i !== 'risk_avoided') }).some((m) => /Risk avoided/.test(m)));
});
// REQ-435 fail-first (hz18r3): the list is sorted by value, so a hand-typed lower number drops the row out of the 20 shown; the walk must find it again through Show all.
test('REQ-435: findRow presses Show all when the use case left the shortlist', async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const p = await b.newPage(); p.setDefaultTimeout(2000);
    await p.setContent(`<div id="l"><div><input type="checkbox" aria-label="Select Other"><button>Build MVP</button></div></div><button id="s">Show all 47</button>`);
    await p.evaluate(() => { document.getElementById('s').onclick = () => { document.getElementById('l').insertAdjacentHTML('beforeend', '<div id="m"><input type="checkbox" aria-label="Select Mine"><button>Build MVP</button></div>'); }; });
    assert.equal(await (await findRow(p, 'Mine')).count(), 1);
  } finally { await b.close(); }
});
