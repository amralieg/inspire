// T-587-UI-06 (REQ-587 W6): domains and subdomains follow the shared rules. "Customers" is refused as a domain (singular), "Billing" as a
// subdomain (2 words), each with the rule shown; a manual domain regroups the tables; moved tables update both counts; a domain under 8
// tables is offered for merge. The names are checked by the shared validator (app/shared/domainRules.mjs). Locked: do not weaken.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const ROUTE = '/api/inspire/domains/propose';
const tbl = (from, n) => Array.from({ length: n }, (_, i) => `main.sales.t${String(from + i).padStart(2, '0')}`);
const CUSTOMER = tbl(1, 12);
const ORDER = tbl(13, 10);
const ASSET = tbl(23, 6);
const SHIPMENT = tbl(29, 9);
const ALL = [...CUSTOMER, ...ORDER, ...ASSET, ...SHIPMENT];
const half = (list) => [list.slice(0, Math.ceil(list.length / 2)), list.slice(Math.ceil(list.length / 2))];
const dom = (name, tables, subs) => ({ name, tables, subdomains: subs.map((s, i) => ({ name: s, tables: half(tables)[i] })) });
const PROPOSAL = { domains: [dom('Customer', CUSTOMER, ['Customer Profile', 'Customer Service']), dom('Order', ORDER, ['Order Capture', 'Order Fulfilment']),
  dom('Asset', ASSET, ['Asset Register', 'Asset Repair'])] };
const REGROUPED = { domains: [PROPOSAL.domains[0], PROPOSAL.domains[1], PROPOSAL.domains[2], dom('Shipment', SHIPMENT, ['Shipment Route', 'Shipment Tracking'])] };
const DRAFT = { businessName: 'Example Co', dataChoice: 'find', tables: ALL.slice(0, 28).map((name) => ({ name })) };

const errors = (ui) => ui.pageErrors.filter((line) => !/status of 40[13]/.test(line));
const draftOf = async (page) => JSON.parse(await page.locator('output[aria-label="Wizard draft"]').innerText());
const ready = (page) => page.locator('output[aria-label="Step ready"]').innerText();
const open = (mount) => openUi('wizStep', {}, '&step=domains', { mount, init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, DRAFT) });
// REQ-606 ux_4: domain and subdomain actions sit in one row menu; this opens it and picks the item.
// REQ-647 supersedes the menu: a tile has icon buttons (Rename domain, Remove X, Merge X, Split X); a subdomain has a Rename subdomain button. No "Domain actions" button.
const act = async (row, _menu, item) => { await row.getByRole('button', { name: item.replace(/ domain$| subdomain$/, (m) => m), exact: false }).first().click(); };
const counts = async (page) => Object.fromEntries(await page.locator('[data-domain]').evaluateAll((els) => els.map((el) => [el.getAttribute('data-domain'), el.querySelector('[data-domain-count]').textContent.trim()])));

test('T-587-UI-06: Customers is refused as a domain and Billing as a subdomain, each with its rule; a valid name is accepted', async () => {
  const ui = await open((app) => app.post(ROUTE, (_req, res) => res.json(PROPOSAL)));
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="domains"]');
    await step.locator('[data-domain="Customer"]').waitFor({ timeout: 15000 });
    const customer = step.locator('[data-domain="Customer"]');
    await act(customer, '', 'Rename domain'); // REQ-647: was the Domain actions menu
    await customer.getByLabel('Domain name').fill('Customers');
    await customer.getByRole('button', { name: 'Save name' }).click();
    await customer.getByRole('alert').waitFor();
    assert.match(await customer.getByRole('alert').innerText(), /singular/i, 'the rule is shown');
    assert.equal((await draftOf(page)).domains[0].name, 'Customer', 'the refused name is not saved');
    await customer.getByLabel('Domain name').fill('Client');
    await customer.getByRole('button', { name: 'Save name' }).click();
    await step.locator('[data-domain="Client"]').waitFor();
    assert.equal((await draftOf(page)).domains[0].name, 'Client');

    const sub = step.locator('[data-domain="Order"] [data-subdomain="Order Capture"]');
    await act(sub, '', 'Rename subdomain'); // REQ-647: was the Subdomain actions menu
    await sub.getByLabel('Subdomain name').fill('Billing');
    await sub.getByRole('button', { name: 'Save name' }).click();
    await sub.getByRole('alert').waitFor();
    assert.match(await sub.getByRole('alert').innerText(), /2 words/i, 'the rule is shown');
    assert.deepEqual((await draftOf(page)).domains[1].subdomains.map((s) => s.name), ['Order Capture', 'Order Fulfilment']);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('T-587-UI-06: a manual domain asks Inspire to regroup the tables and shows the suggested subdomains', async () => {
  const asked = [];
  // REQ-602 spec sync (c19_domstream): one proposal may be several chunk requests, so the asks are counted per round (with or without `add`).
  const ui = await open((app) => app.post(ROUTE, (req, res) => { asked.push(req.body); res.json(req.body.add ? REGROUPED : PROPOSAL); }));
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="domains"]');
    await step.locator('[data-domain="Customer"]').waitFor({ timeout: 15000 });
    await until(async () => (await ready(page)) === 'yes', 'the first proposal is settled');
    const first = asked.length;
    await step.getByRole('button', { name: 'Add domain' }).click();
    await step.getByLabel('New domain name').fill('Shipments');
    await step.getByRole('button', { name: 'Add', exact: true }).click();
    await step.getByRole('alert').waitFor();
    assert.match(await step.getByRole('alert').innerText(), /singular/i);
    assert.equal(asked.length, first, 'a refused name asks nothing');
    await step.getByLabel('New domain name').fill('Shipment');
    await step.getByRole('button', { name: 'Add', exact: true }).click();
    await step.locator('[data-domain="Shipment"] [data-subdomain="Shipment Route"]').waitFor({ timeout: 15000 });
    await until(async () => (await ready(page)) === 'yes', 'the regroup is settled');
    const round = asked.slice(first);
    assert.ok(round.length >= 1);
    for (const body of round) assert.deepEqual(body.add, ['Shipment'], 'the manual domain is sent');
    assert.equal(new Set(round.flatMap((b) => b.tables.map((t) => t.name))).size, 28, 'the tables are sent');
    assert.match((await counts(page)).Shipment, /9 tables/);
    const mine = (await draftOf(page)).domains.find((d) => d.name === 'Shipment');
    assert.equal(mine.userNamed, true, 'a manual domain is the user\'s name');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('T-587-UI-06: moving 3 tables between domains updates both counts', async () => {
  const ui = await open((app) => app.post(ROUTE, (_req, res) => res.json(PROPOSAL)));
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="domains"]');
    await step.locator('[data-domain="Customer"]').waitFor({ timeout: 15000 });
    assert.match((await counts(page)).Customer, /12 tables/);
    assert.match((await counts(page)).Order, /10 tables/);
    const from = step.locator('[data-domain="Customer"]');
    await from.getByRole('button', { name: 'Split Customer', exact: true }).click(); // REQ-647: Split picks tables and moves them (was Domain actions > Move tables)
    for (const t of CUSTOMER.slice(0, 3)) await from.getByLabel(t, { exact: true }).check();
    await from.getByLabel('Move to').selectOption('Order');
    await from.getByRole('button', { name: 'Move', exact: true }).click();
    await until(async () => /9 tables/.test((await counts(page)).Customer), 'Customer shows 9');
    assert.match((await counts(page)).Order, /13 tables/);
    const d = (await draftOf(page)).domains;
    assert.equal(d[0].tables.length, 9);
    assert.equal(d[1].tables.length, 13);
    assert.equal(d[0].subdomains.reduce((n, s) => n + s.tables.length, 0), 9, 'the subdomains follow');
    assert.equal(d[1].subdomains.reduce((n, s) => n + s.tables.length, 0), 13);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('T-587-UI-06: a domain under 8 tables is offered for merge, and merging moves its tables', async () => {
  const ui = await open((app) => app.post(ROUTE, (_req, res) => res.json(PROPOSAL)));
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="domains"]');
    await step.locator('[data-domain="Asset"]').waitFor({ timeout: 15000 });
    assert.equal(await step.getByRole('button', { name: 'Domain actions' }).count(), 0, 'REQ-647: no Domain actions button');
    const small = step.locator('[data-domain="Asset"]');
    await step.locator('[data-domains-small-hint]').waitFor();
    await until(async () => (await ready(page)) === 'yes', 'ready with 3 valid domains');
    await small.getByRole('button', { name: 'Merge Asset', exact: true }).click(); // REQ-647: the merge icon on the tile
    await small.getByLabel('Merge into').selectOption(await small.getByLabel('Merge into').locator('option').first().getAttribute('value'));
    await small.getByRole('button', { name: 'Merge', exact: true }).click();
    await until(async () => (await draftOf(page)).domains.length === 2, 'Asset merged away');
    const d = (await draftOf(page)).domains;
    assert.equal(d.reduce((n, x) => n + x.tables.length, 0), 28, 'no table lost');
    await until(async () => (await ready(page)) === 'no', 'two domains are under the minimum of 3');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// T-604-01 (REQ-604): 9,000 tables go to the model in chunks; each domain shows as soon as its chunk answers, with a progress bar (chunks done/total);
// a failing chunk is retried once, then skipped with a note; a dedupe/merge pass shows as its own line; never "did not return domains".
test('T-604-01: 9,000 tables stream in chunks with progress, a retried and a skipped chunk, then a dedupe line', async () => {
  const CHUNK = 100; // c23_timeouts: the chunk is 100 tables (a model call over 100 outlasts the Apps proxy limit), so 9,000 tables are 90 chunks
  const big = Array.from({ length: 9000 }, (_, i) => ({ name: `main.sales.t${i}` }));
  const letters = (i) => `x${'abcdefghijklmnopqrtuvwxyz'[i % 25]}${'abcdefghijklmnopqrtuvwxyz'[Math.floor(i / 25)]}`; // never ends in s (plural)
  const calls = {};
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const answer = (chunk) => { const h = Math.ceil(chunk.length / 2); return { domains: [dom('Customer', chunk.slice(0, h), ['Customer Profile', 'Customer Service']),
    dom(`Zone${letters(Math.floor(Number(chunk[0].name.slice(12)) / CHUNK))}`, chunk.slice(h), ['Zone Alpha', 'Zone Beta'])] }; };
  const ui = await openUi('wizStep', {}, '&step=domains', {
    mount: (app) => app.post(ROUTE, async (req, res) => {
      const at = Math.floor(Number(req.body.tables[0].name.slice(12)) / CHUNK);
      calls[at] = (calls[at] || 0) + 1;
      if (at === 1) await gate;
      if (at === 7 || (at === 4 && calls[at] === 1)) return res.status(502).json({ error: 'The model did not return domains. Try again.' });
      return res.json(answer(req.body.tables));
    }),
    init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { businessName: 'Example Co', dataChoice: 'find', tables: big }),
  });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="domains"]');
    await step.locator('[data-domain="Customer"]').waitFor({ timeout: 20000 });
    const bar = step.getByRole('progressbar');
    assert.equal(await bar.getAttribute('aria-valuemax'), '90', 'chunks total');
    assert.ok(Number(await bar.getAttribute('aria-valuenow')) >= 1 && Number(await bar.getAttribute('aria-valuenow')) < 90, 'some chunks are done while the gated second is still being asked (up to 6 run at once)');
    assert.ok(await step.locator('[data-domain^="Zone"]').count() >= 1, 'the first chunk\'s domains are on screen already (more may be, up to 6 run at once)');
    release();
    await step.locator('[data-domains-dedupe]').waitFor({ timeout: 60000 });
    assert.match(await step.locator('[data-domains-dedupe]').innerText(), /^\d+ found, merged to \d+/); // REQ-640 wording
    assert.match(await step.locator('[data-domains-skipped]').innerText(), /1 of 90 chunks skipped/, 'a chunk that fails at every size is skipped, with the note');
    assert.ok(calls[4] >= 2, 'a failed chunk is retried');
    assert.ok(calls[7] >= 2, 'REQ-640: a failing chunk is retried (in halves) before it is given up');
    assert.equal(await step.getByText(/did not return domains/).count(), 0);
    const d = (await draftOf(page)).domains;
    assert.equal(d.length, 25);
    assert.equal(d.reduce((n, x) => n + x.tables.length, 0), 9000 - CHUNK, 'REQ-640: all but the one chunk that fails at every size');
    await until(async () => (await ready(page)) === 'yes', 'ready');
    assert.deepEqual(errors(ui).filter((line) => !/status of 502/.test(line)), [], 'only the three deliberate 502s');
  } finally { await ui.close(); }
});

// RC11D-B2-01 (c23_timeouts): on install d, 3,496 tables ran in 12 chunks of 300 and 11 failed ("did not answer"): one model call over 300
// tables outlasts the Apps proxy's request limit. The route here refuses a request over 100 tables with the proxy's 504, as the proxy does.
test('T-604-01b: 3,496 tables all group, none skipped, when a request over 100 tables dies at the proxy', async () => {
  const many = Array.from({ length: 3496 }, (_, i) => ({ name: `main.sales.t${i}` }));
  const ui = await openUi('wizStep', {}, '&step=domains', {
    mount: (app) => app.post(ROUTE, (req, res) => (req.body.tables.length > 100
      ? res.status(504).json({ error: 'upstream request timeout' })
      // fixture: three domains per chunk, so the step meets domain_count.min (3) and can be ready
      : res.json({ domains: ['Customer', 'Order', 'Product'].map((n, k) => dom(n, req.body.tables.map((t) => t.name).filter((_, i) => i % 3 === k), [`${n} Profile`, `${n} Service`])) }))),
    init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { businessName: 'Example Co', dataChoice: 'find', tables: many }),
  });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="domains"]');
    await until(async () => (await ready(page)) === 'yes', 'every chunk answered', 90000);
    assert.equal(await step.locator('[data-domains-skipped]').count(), 0, 'no chunk is skipped');
    assert.equal((await draftOf(page)).domains.reduce((n, x) => n + x.tables.length, 0), 3496, 'every table is grouped');
  } finally { await ui.close(); }
});

// REQ-602 / T-602-01 (c19_602): a catalog small enough for one chunk (the usual case) still shows the shared progress bar with done of
// total while the domains are proposed; no wait is a bare line of text.
test('T-602-01: a one-chunk Domains wait shows a progress bar with done of total (fails on 0b97ccde9)', async () => {
  // REQ-602 spec sync (c19_domstream): 28 tables now stream in several chunks, so "small enough for one chunk" is a 6-table catalog.
  const ui = await openUi('wizStep', {}, '&step=domains', { mount: (app) => app.post(ROUTE, () => {}),
    init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { ...DRAFT, tables: DRAFT.tables.slice(0, 6) }) });
  try {
    const step = ui.page.locator('[data-wiz-step="domains"]');
    const bar = step.getByRole('progressbar');
    await until(async () => (await bar.count()) === 1, 'the one-chunk wait shows a progress bar', 15000);
    assert.equal(await bar.getAttribute('aria-valuemax'), '1', 'one chunk: the total is 1');
    assert.equal(await bar.getAttribute('aria-valuenow'), '0', 'none done yet');
    assert.doesNotMatch(await step.innerText(), /minute/);
  } finally { await ui.close(); }
});

// REQ-602 / T-602-02 (c19_domstream): a usual catalog (28 tables, under one 300-table chunk) is no longer one silent request. Its tables go
// in several chunk requests, each chunk's domains show while the next is still asked, a merging state shows, then the deduped list replaces them.
const GROUPS = [['Customer', CUSTOMER, ['Customer Profile', 'Customer Service']], ['Order', ORDER, ['Order Capture', 'Order Fulfilment']],
  ['Asset', ASSET, ['Asset Register', 'Asset Repair']]];
const answerFor = (asked) => ({ domains: GROUPS.map(([name, all, subs]) => [name, all.filter((t) => asked.includes(t)), subs])
  .filter(([, tables]) => tables.length).map(([name, tables, subs]) => dom(name, tables, subs)) });

test('T-602-02: 28 tables stream in chunks, the first chunk shows while the next is asked, a merging state shows, then 3 deduped domains (fails on 8ee91c0db: one request of 28 tables)', async () => {
  const bodies = [];
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const ui = await open((app) => app.post(ROUTE, async (req, res) => {
    bodies.push(req.body);
    if (bodies.length === 2) await gate;
    res.json(answerFor(req.body.tables.map((t) => t.name)));
  }));
  const { page } = ui;
  try {
    await page.evaluate(() => { window.__sawMerging = false; new MutationObserver(() => { if (/Merging duplicate domains/.test(document.body.innerText)) window.__sawMerging = true; }).observe(document.body, { subtree: true, childList: true, characterData: true }); });
    const step = page.locator('[data-wiz-step="domains"]');
    await until(async () => bodies.length >= 2, 'a second chunk is asked', 15000);
    assert.ok(bodies[0].tables.length < 28, `the first request carries a chunk, not all 28 tables (got ${bodies[0].tables.length})`);
    await step.locator('[data-domain]').first().waitFor({ timeout: 15000 });
    const bar = step.getByRole('progressbar');
    assert.ok(Number(await bar.getAttribute('aria-valuemax')) >= 2, 'the bar counts the chunks');
    assert.ok(Number(await bar.getAttribute('aria-valuenow')) >= 1 && Number(await bar.getAttribute('aria-valuenow')) < Number(await bar.getAttribute('aria-valuemax')), 'some chunks are done while the gated second is still asked (up to 6 run at once)');
    assert.equal(await step.locator('[data-busy-hint]').count(), 0, 'REQ-602: the wait shows no time hint');
    assert.doesNotMatch(await step.innerText(), /about a minute|takes a minute/i, 'REQ-602: no "takes a minute" text');
    release();
    // REQ-640 supersedes the REQ-606 sync: the dedupe line shows after every multi-chunk pass, even when nothing merged ("X found, merged to Y").
    await until(async () => (await ready(page)) === 'yes', 'the merge pass is done', 30000);
    assert.match(await step.locator('[data-domains-dedupe]').innerText(), /^\d+ found, merged to 3/, 'the dedupe line is always seen');
    assert.equal(await page.evaluate(() => window.__sawMerging), true, 'the merging state was on screen');
    const asked = bodies.flatMap((b) => b.tables.map((t) => t.name));
    assert.equal(asked.length, 28, 'each table is asked once');
    assert.equal(new Set(asked).size, 28);
    const d = (await draftOf(page)).domains;
    assert.deepEqual(d.map((x) => x.name).sort(), ['Asset', 'Customer', 'Order']);
    assert.equal(new Set(d.flatMap((x) => x.tables)).size, 28, 'every table placed once');
    assert.equal(d.reduce((n, x) => n + x.tables.length, 0), 28);
    await until(async () => (await ready(page)) === 'yes', 'ready');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// REQ-602 / T-602-03 (c19_domstream): the model failing on part of a usual catalog no longer dead-ends the step on "The model did not return
// domains. Try again.": the failed chunk is asked once more, then skipped with the note, and the domains found in the other chunks stay.
test('T-602-03: a chunk that fails twice is skipped and the other chunks\' domains stay; no "did not return domains" dead end (fails on 8ee91c0db: the one request fails, the step shows only the error)', async () => {
  const bodies = [];
  const ui = await open((app) => app.post(ROUTE, (req, res) => {
    bodies.push(req.body);
    const names = req.body.tables.map((t) => t.name);
    if (names.includes(ALL[0])) return res.status(502).json({ error: 'The model did not return domains. Try again.' });
    return res.json(answerFor(names));
  }));
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="domains"]');
    await step.locator('[data-domains-skipped]').waitFor({ timeout: 30000 });
    assert.match(await step.locator('[data-domains-skipped]').innerText(), /^1 of \d+ chunks skipped/);
    assert.equal(bodies.filter((b) => b.tables.some((t) => t.name === ALL[0])).length, 5, 'REQ-640: the failed chunk is split 8, 4, 2, 1 and the single table is asked once more, then skipped');
    assert.equal(await step.getByText(/did not return domains/).count(), 0);
    assert.equal(await step.getByRole('alert').count(), 0, 'no error dead end');
    assert.ok(await step.locator('[data-domain="Asset"]').count() === 1, 'the domains of the answered chunks stay on screen');
    assert.deepEqual(errors(ui).filter((line) => !/status of 502/.test(line)), [], 'only the deliberate 502s');
  } finally { await ui.close(); }
});

// REQ-640 (reopens REQ-604): Amr saw no domains arriving, no progress and no dedupe line. A fake route answers each of 4 chunks after a delay; in order:
// tiles show after chunk 1 and before the last chunk, a progressbar moves n of N, a "X found, merged to Y" line follows, and the step is ready only at the end.
test('T-640-01: tiles appear per chunk, the progressbar moves n of N, then "X found, merged to Y", and ready only at the end', async () => {
  const asked = [];
  const ui = await open((app) => app.post(ROUTE, async (req, res) => {
    const names = req.body.tables.map((t) => t.name);
    const i = asked.push(names) - 1;
    await new Promise((r) => setTimeout(r, 700));
    res.json({ domains: [dom('Customer', names.slice(0, 4), ['Customer Profile', 'Customer Service']), dom(`Zone${'abcdefgh'[i]}x`, names.slice(4), ['Zone Alpha', 'Zone Beta'])] });
  }));
  const { page } = ui;
  try {
    await page.evaluate(() => {
      window.__seen = { bar: [], tilesAtBar: [], dedupe: '', readyEarly: false };
      new MutationObserver(() => {
        const bar = document.querySelector('[role="progressbar"]');
        if (bar) { const n = Number(bar.getAttribute('aria-valuenow')); const last = window.__seen.bar[window.__seen.bar.length - 1]; if (n !== last) { window.__seen.bar.push(n); window.__seen.tilesAtBar.push(document.querySelectorAll('[data-domain]').length); } }
        const line = document.querySelector('[data-domains-dedupe]');
        if (line && !window.__seen.dedupe) window.__seen.dedupe = line.textContent.trim();
        if (bar && document.querySelector('output[aria-label="Step ready"]')?.textContent === 'yes') window.__seen.readyEarly = true;
      }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
    });
    const step = page.locator('[data-wiz-step="domains"]');
    await step.locator('[data-domain]').first().waitFor({ timeout: 15000 });
    const bar = step.getByRole('progressbar');
    assert.ok(Number(await bar.getAttribute('aria-valuenow')) < Number(await bar.getAttribute('aria-valuemax')), '1. tiles are on screen before the last chunk');
    await until(async () => (await ready(page)) === 'yes', 'the step is done', 30000);
    const seen = await page.evaluate(() => window.__seen);
    assert.equal(asked.length, 4, 'four chunks of 8 tables');
    const steps = seen.bar.filter((n) => n > 0);
    assert.ok(steps.every((n, k) => k === 0 || n > steps[k - 1]), `2. the bar moves n of N, never back (it may jump by more than one: ${steps})`);
    assert.equal(steps[steps.length - 1], 4, 'the bar ends at the total');
    assert.ok(seen.tilesAtBar[0 + seen.bar.indexOf(steps[0])] > 0, 'a tile is already on screen when the bar first shows a count');
    assert.match(seen.dedupe, /^8 found, merged to 5\b/, '3. the dedupe line counts what the chunks returned and what is left');
    assert.equal(seen.readyEarly, false, '4. the step is not ready while the bar is on screen (Next stays disabled)');
    assert.equal(await step.getByRole('progressbar').count(), 0, 'the bar is gone at the end');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// REQ-640 "never silently skipped": a chunk the proxy kills (504 over 4 tables, as it kills a slow model call) is asked again in halves until it answers.
test('T-640-02: a chunk that dies at the proxy is retried in halves; no table is skipped', async () => {
  const ui = await open((app) => app.post(ROUTE, (req, res) => (req.body.tables.length > 4
    ? res.status(504).json({ error: 'upstream request timeout' })
    : res.json({ domains: ['Customer', 'Order', 'Asset'].map((n, k) => dom(n, req.body.tables.map((t) => t.name).filter((_, i) => i % 3 === k), [`${n} Profile`, `${n} Service`])) }))));
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="domains"]');
    await until(async () => (await ready(page)) === 'yes', 'every table grouped', 30000);
    assert.equal(await step.locator('[data-domains-skipped]').count(), 0, 'nothing skipped');
    assert.equal((await draftOf(page)).domains.reduce((n, x) => n + x.tables.length, 0), 28, 'every table is grouped');
  } finally { await ui.close(); }
});

// REQ-647: domains are tiles, 5 per row at 1440, each with its table count and remove, merge and split icons; a big + tile adds a domain and picks its tables;
// Remove all clears them; there is no "Domain actions" button.
test('T-647-01: tiles 5 per row with count, remove, merge and split icons; a + tile with a table picker; Remove all; no Domain actions', async () => {
  const names = ['Customer', 'Order', 'Asset', 'Shipment', 'Invoice', 'Supplier'];
  const per = (i) => ALL.filter((_, k) => k % names.length === i);
  const six = { domains: names.map((n, i) => dom(n, per(i), [`${n} Profile`, `${n} Service`])) };
  const ui = await open((app) => app.post(ROUTE, (_req, res) => res.json(six)));
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="domains"]');
    await step.locator('[data-domain="Supplier"]').waitFor({ timeout: 15000 });
    await until(async () => (await ready(page)) === 'yes', 'settled');
    const tops = await step.locator('[data-domain]').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
    assert.deepEqual([tops.filter((t) => t === tops[0]).length, new Set(tops).size], [5, 2], 'five tiles in the first row, the sixth below');
    const tile = step.locator('[data-domain="Order"]');
    assert.match(await tile.locator('[data-domain-count]').innerText(), /\d+ tables?/);
    for (const label of ['Remove Order', 'Merge Order', 'Split Order']) assert.equal(await tile.getByRole('button', { name: label, exact: true }).count(), 1, label);
    assert.equal(await step.getByRole('button', { name: 'Domain actions' }).count(), 0, 'the Domain actions button is gone');
    await step.locator('[data-wiz-domains-grid] [data-domain-add]').getByRole('button', { name: 'Add domain', exact: true }).click(); // the big + tile lives in the grid
    await step.getByLabel('New domain name').fill('Warehouse');
    await step.getByLabel(ALL[0], { exact: true }).check(); // the table picker
    await step.getByRole('button', { name: 'Add', exact: true }).click();
    await step.locator('[data-domain="Warehouse"]').waitFor({ timeout: 15000 });
    assert.ok((await draftOf(page)).domains.find((d) => d.name === 'Warehouse').tables.includes(ALL[0]), 'the picked table is in the new domain');
    await tile.getByRole('button', { name: 'Remove Order', exact: true }).click();
    await until(async () => (await step.locator('[data-domain="Order"]').count()) === 0, 'Order removed');
    await step.getByRole('button', { name: 'Remove all', exact: true }).click();
    await until(async () => (await step.locator('[data-domain]').count()) === 0, 'all removed');
    await step.locator('[data-wiz-domains-grid] [data-domain-add]').getByRole('button', { name: 'Add domain', exact: true }).click(); // still there after Remove all
    await step.getByLabel('New domain name').fill('Depot');
    await step.getByLabel(ALL[1], { exact: true }).check();
    await step.getByRole('button', { name: 'Add', exact: true }).click();
    await until(async () => (await step.locator('[data-domain]').count()) === 1, 'one domain added after Remove all');
    assert.equal(await step.getByRole('button', { name: 'Add domain', exact: true }).count(), 1, 'one add entry point');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// RC11K5-K00-04: "Plant Site" and "Plant Sites" are one subdomain, and the header says "so far" until the grouping ends (needs serverless ui).
test('RC11K5-K00-04: singular and plural subdomains merge across chunks; the header reads "so far" until grouping ends', async () => {
  let n = 0;
  const ui = await open((app) => app.post(ROUTE, async (req, res) => {
    const names = req.body.tables.map((t) => t.name);
    const i = n++;
    await new Promise((r) => setTimeout(r, 600));
    res.json({ domains: [{ name: 'Plant', tables: names.slice(0, 4), subdomains: [{ name: i % 2 ? 'Plant Sites' : 'Plant Site', tables: names.slice(0, 4) }] }, dom(`Zone${'abcdefgh'[i]}x`, names.slice(4), ['Zone Alpha', 'Zone Beta'])] });
  }));
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="domains"]');
    const head = step.locator('[data-wiz-domains-summary]');
    await head.waitFor({ timeout: 15000 });
    assert.match(await head.innerText(), /so far/, 'a mid-grouping count says so far');
    await until(async () => (await ready(page)) === 'yes', 'the step is done', 30000);
    assert.doesNotMatch(await head.innerText(), /so far/, 'the final count is plain');
    const plant = (await draftOf(page)).domains.find((d) => d.name === 'Plant');
    assert.equal(plant.subdomains.length, 1, 'one Plant Site subdomain, not two');
    assert.equal(plant.subdomains[0].tables.length, 16, 'four chunks of 4 tables join in the one subdomain');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});
