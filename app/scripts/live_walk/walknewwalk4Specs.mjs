import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checks } from './rowwalk.mjs';

export const SPECS = {};
const spec = (id, expect, needs = []) => { SPECS[id] = { id, needs, route: () => '', expect }; };
const txt = async (page) => (await page.locator('body').innerText()).replace(/\s+/g, ' ');
const numsOf = (t) => (String(t).match(/\d[\d,]*(?:\.\d+)?/g) || []).map((x) => Number(x.replace(/,/g, '')));
const norm = (t) => String(t).replace(/\s+/g, ' ').trim();
const CHROME = /\b(Next|Back|Skip|Done|Finish|Close|Previous)\b|\b\d+\s*(of|\/)\s*\d+\b/g;
export const JARGON = /AI Enhanced Discovery reads it|PERMISSION_DENIED|\bGRANT\b|snake_case|\b[a-z]+_[a-z]+_[a-z]+\b/;
export const BARE_APP = /(?<!Agentic )(?<!Genie )\bApp\b(?! ?(?:URL|name|link|service))/g;
export const newLines = (before, after, q) => { const had = new Set(String(before).split('\n').map(norm)); return String(after).split('\n').map(norm).filter((l) => l && !had.has(l) && !(q && l.includes(norm(q)))); };

export async function askAgent(page, q) {
  const open = page.getByRole('button', { name: /Genie|Agent|Ask/ }).first(); if (await open.count()) await open.click().catch(() => {});
  const box = page.locator('textarea, input[type=text]').last(); await box.waitFor({ timeout: 20000 });
  const before = await page.locator('body').innerText(); const marks = await page.locator('svg, canvas, img').count();
  await box.fill(q); await box.press('Enter');
  const grown = await page.waitForFunction((n) => document.body.innerText.length > n + 40, before.length, { timeout: Number(process.env.WALK_AGENT_MS) || 90000 }).then(() => true).catch(() => false);
  await page.waitForTimeout(Number(process.env.WALK_SETTLE_MS) || 1500);
  const after = await page.locator('body').innerText();
  return { grown, answer: newLines(before, after, q).join(' '), marks: (await page.locator('svg, canvas, img').count()) - marks };
}

spec('D-147', async (page) => { const c = checks(); const t = await txt(page);
  c.ok(/\b0 flagged\b/.test(t), 'the "0 flagged" line is shown'); c.ok(!/No matching records found/.test(t), '"No matching records found" is absent');
  c.ok((await page.locator('[data-row], [data-record], tbody tr').count()) > 0, 'all records are listed');
  const v = page.locator('[data-kpi-value]'); const k = (await v.count()) ? await v.allInnerTexts() : await page.locator('[data-kpi], .kpi').allInnerTexts();
  c.ok(k.length > 0, 'KPI tiles are shown'); c.ok(k.length > 0 && k.every((x) => numsOf(x).length > 0 && numsOf(x).every((n) => n === 0)), `every KPI reads 0 (${norm(k.join(' | ')).slice(0, 80)})`); return c.failures; });

spec('D-180A', async (page, a) => { const c = checks(); const mv = a.metricView;
  if (a.stage === 'tables') { const l = page.locator('[data-use-case-tables], [data-uc-tables], [data-tables]').first(); const n = await l.count(); c.ok(n > 0, "a use case's tables list is open");
    if (n) { const t = await l.innerText(); c.ok(t.trim().length > 0, 'the use case tables list is not empty'); c.ok(!t.includes(mv), `the metric view ${mv} is not in the use case's tables`); } return c.failures; }
  const f = page.locator('[data-data-filters], [data-data-management]').first(); const n = await f.count(); c.ok(n > 0, 'the Data Filters section is open');
  if (n) { const t = await f.innerText(); c.ok(t.trim().length > 0, 'the Data Filters section lists content'); c.ok(!t.includes(mv), `the metric view ${mv} is not in Data Filters`); } return c.failures; });

spec('D-AGENT', async (page, a) => { const c = checks(); const lab = a.label ?? await txt(page); c.ok(/Agentic app/.test(lab), 'the label "Agentic app" is shown');
  const f = await askAgent(page, 'What should I act on first, and why?'); c.ok(f.grown && f.answer.length > 40, 'the free question gets an answer other than its own echo');
  c.ok(/at stake|\$\s?\d|\d+\s?(k|m)\b|value of|worth/i.test(f.answer), 'the answer names the value at stake'); c.ok(/\bbecause\b|\bwhy act\b|\breason\b|\bso that\b|\bact now\b/i.test(f.answer), 'the answer says why to act');
  const o = await askAgent(page, 'Show outlier graphs'); c.ok(o.grown && o.marks > 0 && /outlier/i.test(o.answer), 'the outlier request draws a graph and says what the outliers are');
  const e = await askAgent(page, 'Draft an email to the owner'); c.ok(e.grown && /(Subject|Dear|Hi|Hello)\b/.test(e.answer) && e.answer.length > 80, 'the email request returns a drafted email');
  const n = await askAgent(page, 'List customer first names'); c.ok(n.grown && (n.answer.match(/\b[A-Z][a-z]{2,}\b/g) || []).length >= 2 && !/cannot|can't|unable|not able/i.test(n.answer), 'the first-names request lists names'); return c.failures; });

spec('D-C1', async (page) => { const c = checks(); const t0 = await txt(page); c.ok(/Data Filters?/i.test(t0), 'Data Filters are on the Launch step');
  const f = page.getByPlaceholder(/Contoso|Acme/).first(); if (!(await f.count())) { c.ok(false, 'the label field is on the Launch step'); return c.failures; }
  const state = async () => ({ inv: await page.locator('[aria-invalid="true"]').count(), al: await page.locator('[role=alert]').count(), err: /too (long|many)|at most 6|no more than 6|maximum of 6/i.test(await txt(page)) });
  await f.fill('Retail Sales'); await page.waitForTimeout(300); const s2 = await state(); c.ok(s2.inv === 0 && s2.al === 0 && !s2.err, 'a 2-word label is accepted');
  await f.fill('one two three four five six'); await page.waitForTimeout(300); const s6 = await state(); c.ok(s6.inv === 0 && s6.al === 0 && !s6.err, 'a 6-word label is accepted');
  await f.fill('one two three four five six seven'); await page.waitForTimeout(300); const s7 = await state(); c.ok(s7.inv > s6.inv || s7.al > s6.al || (s7.err && !s6.err), 'a 7-word label is rejected (state changes only at 7 words)'); return c.failures; });

spec('D-COV-1A', async (page, a) => { const c = checks(); const role = async (name) => { const r = page.locator('li, tr, [data-table], [data-row]', { hasText: name }).last(); return (await r.count()) ? norm(await r.innerText()) : null; };
  const f = await role(a.fact); const m = await role(a.master); c.ok(f !== null, 'the transactional table is listed'); c.ok(m !== null, 'the FK-reachable master table is listed');
  if (f !== null) c.ok(/primary|transactional/i.test(f) && !/context/i.test(f), 'the transactional table is marked primary'); if (m !== null) c.ok(/context|master|lookup|reference/i.test(m) && !/primary/i.test(m), 'the master table is marked as context');
  for (const n of String(a.tables || '').split(',').filter(Boolean)) c.ok((await role(n)) !== null || new RegExp(`${n}[^.]{0,80}(because|reason|left out|dropped)`, 'i').test(await txt(page)), `table ${n} is listed or its drop has a stated reason`); return c.failures; });

spec('D-EXEC-5A', async (page, a) => { const c = checks(); const ap = String(a.applied || '');
  c.ok(/GRANT[^;]*ON TABLE/i.test(ap), 'the automatic grants are issued per table'); c.ok(!/ON (ALL TABLES IN )?(SCHEMA|CATALOG)/i.test(ap.replace(/GRANT USE (SCHEMA|CATALOG)[^;]*/gi, '')), 'no automatic grant is schema or catalog wide');
  await page.locator('[data-permission-advanced] summary').first().click().catch(() => {}); const sql = await page.locator('[data-permission-statements]').allInnerTexts().then((x) => x.join('\n')).catch(() => '');
  c.ok(/GRANT/.test(sql), 'the dialog lists SQL'); c.ok(/ON (ALL TABLES IN )?(SCHEMA|CATALOG)/i.test(sql) && !/ON TABLE/i.test(sql), 'the SQL in the dialog is coarse (schema or catalog level)');
  const copied = await page.locator('[data-permission-copy]').count(); c.ok(copied > 0, 'a Copy button exists'); return c.failures; });

spec('D-KEEP', async (page, a) => { const c = checks(); const t = await txt(page); c.ok(/\bside\b/i.test(t), 'the Build page marks the side build');
  const hrefs = new Set((await page.locator('a:has-text("Open App")').evaluateAll((l) => l.map((e) => e.getAttribute('href') || ''))).filter(Boolean)); c.ok(hrefs.size >= 2, `the new -vN App and the old App sit side by side (${hrefs.size} App links)`);
  c.ok([...hrefs].some((h) => /-v\d+/.test(h)), 'one App carries the -vN name');
  c.ok(!!a.oldPublished && norm(a.oldNow || '').includes(norm(a.oldPublished)), 'the old App views are not swapped (its published line is unchanged)');
  const rm = page.getByRole('button', { name: /Remove/ }); c.ok((await rm.count()) >= 1, 'a remove action is offered');
  if (await rm.count()) { await rm.first().click().catch(() => {}); await page.waitForTimeout(400); const d = norm(await page.locator('[role=dialog], [data-confirm]').first().innerText().catch(() => '')); c.ok(/swap/i.test(d) && /grant/i.test(d), 'remove swaps the views and moves the grants in one step'); await page.keyboard.press('Escape'); } return c.failures; });

spec('D-LABEL209', async (page) => { const t = await txt(page); const c = checks(); const bare = t.match(BARE_APP) || []; c.ok(/Agentic App/.test(t), 'the surface reads "Agentic App"'); c.ok(bare.length === 0, `no bare "App" on a person-facing surface (${bare.length} bare)`); return c.failures; });

spec('D-LIVE', async (page, a) => { const c = checks(); const t = await txt(page); const live = t.match(/\blive\b[^.]{0,40}?\bv(\d+)/i); const side = t.match(/\bside\b[^.]{0,40}?\bv(\d+)/i);
  c.ok(!!live, 'the Build card names the live version'); c.ok(!!side, 'a newer side build is marked "side"'); c.ok(!!live && !!side && Number(side[1]) > Number(live[1]), 'the side build is newer than the live one');
  c.ok(!!live && a.served !== undefined && Number(live[1]) === Number(a.served), `the live version (${live?.[1]}) is the version the live App name serves (${a.served})`); return c.failures; });

spec('D-NESTGROUP', async (page, a) => { const c = checks(); const t = await txt(page); c.ok(!/one value|only one value|single value/i.test(t), 'the finer grouping is not refused as one-value');
  const chosen = (await page.locator('[data-grouping-chosen]').allInnerTexts()).join(' '); c.ok(chosen.toLowerCase().includes(String(a.finer).toLowerCase()), `the finer column ${a.finer} is kept in the chosen grouping ("${norm(chosen).slice(0, 60)}")`); return c.failures; });

spec('D-PATCH-6A', async (page, a) => { const c = checks(); const t = await txt(page); c.ok(a.health >= 200 && a.health < 400, `the install answers (HTTP ${a.health})`);
  c.ok(!/INSPIRE_SCHEMA|schema[^.]{0,40}(not set|required|missing|empty)/i.test(`${t} ${a.monitor || ''}`), 'no schema error');
  c.ok(a.launchStatus >= 200 && a.launchStatus < 300 && !!a.sessionId, `Discover launched with a session id (HTTP ${a.launchStatus})`);
  c.ok(/Use Case Generation|Business Context|model|Claude|Generating/i.test(a.monitor || '') && !/(model|endpoint|Claude)[^.]{0,60}(denied|forbidden|403|not allowed)/i.test(a.monitor || ''), 'the model call ran without a permission error'); return c.failures; });

spec('D-SL-14', async (page, a) => { const c = checks(); const u = (x) => String(x).replace(/#.*$/, '').replace(/\/$/, '');
  c.ok(!!a.link, 'Review offers an Open App link'); c.ok(!!a.link && u(a.link) === u(a.builtUrl), 'the Open App link points to the generated App as built');
  for (const [i, r] of [a.r1, a.r2].entries()) c.ok(r?.status === 200, `user ${i + 1} gets the use case page (HTTP ${r?.status})`);
  c.ok(!!a.r1 && !!a.r2 && a.r1.scripts.length > 0 && JSON.stringify(a.r1.scripts) === JSON.stringify(a.r2.scripts), 'every user is served the same generated App build'); return c.failures; });

spec('D-SL-9A', async (page, a) => { const c = checks(); const listed = (await page.locator('[data-permission-dialog] li').allInnerTexts()).map(norm).join('\n').toLowerCase();
  for (const m of a.missing) c.ok(listed.includes(m.toLowerCase()), `the missing grant ${m} is listed`); for (const p of a.present) c.ok(!listed.includes(p.toLowerCase()), `the held grant ${p} is not listed`); c.ok(listed.length > 0, 'the dialog lists grants'); return c.failures; });

spec('D-WHERE', async (page, a) => { const c = checks(); const list = () => page.locator('[data-apps-list], [data-app-list]');
  c.ok((await list().count()) === 0, 'the Apps list is absent before the join pick'); const join = page.getByRole('radio', { name: /join|existing|add to/i }).first();
  if (!(await join.count())) c.ok(false, 'a join choice is offered'); else { await join.click(); await page.waitForTimeout(500); c.ok((await list().count()) > 0, 'the Apps list appears after the join pick');
    const items = await list().locator('li, [role=option], option').count(); if (items === 0) c.ok(/no App|none|nothing to join|cannot be joined/i.test(await txt(page)), 'the list stays with a reason when no App can be joined'); else c.ok(true, ''); }
  const gains = page.getByRole('radio', { name: /Gains/ }).first(); if (!(await gains.count())) c.ok(false, 'a Gains choice is offered'); else { await gains.click(); await page.waitForTimeout(400); const nx = page.getByRole('button', { name: /^Next/ }).first(); if (await nx.count()) await nx.click(); await page.waitForTimeout(400);
    const al = norm(await page.locator('[role=alert]').allInnerTexts().then((x) => x.join(' ')).catch(() => '')); c.ok(/\bsign\b|plus or minus|positive|negative/i.test(al), `Gains without a sign is refused with a plain reason ("${al.slice(0, 60)}")`); } return c.failures; });

spec('D-c20-02', async (page, a) => { const c = checks(); const kv = Object.entries(a.stored || {}).filter(([k]) => /help|guide/i.test(k)); c.ok(kv.some(([, v]) => /^"?guide"?$/i.test(String(v))), `the help setting is stored as guide (${JSON.stringify(kv).slice(0, 80)})`);
  c.ok((await page.locator('[data-tour-step]').count()) > 0, 'the guided tour still starts'); return c.failures; });

spec('REQ-012', async (page, a) => { const c = checks(); const G = norm(a.G).toLowerCase(); const has = (s) => (s || []).map((x) => norm(x).toLowerCase()).filter(Boolean);
  for (const k of ['wizard', 'review', 'top', 'work']) c.ok(has(a[k]).some((x) => x.includes(G)), `${k} shows the grouping ${a.G} (${has(a[k]).join(',').slice(0, 50)})`);
  c.ok(has(a.top).join('|') === has(a.work).join('|') || has(a.top).filter((x) => x.includes(G)).join() === has(a.work).filter((x) => x.includes(G)).join(), 'Top filters and Work filters show the identical grouping chip'); return c.failures; });

spec('REQ-013', async (page) => { const c = checks(); const p = page.locator('[role=tabpanel]:visible').first(); if (!(await p.count())) { c.ok(false, 'the Measurement tab panel is open'); return c.failures; } const t = norm(await p.innerText());
  c.ok(/how (it is |to |we )?measure/i.test(t), 'how to measure is explained in the Measurement panel'); c.ok((await p.locator('input[name*="target" i], input[aria-label*="target" i], label:has-text("Target")').count()) > 0, 'the target field is in the Measurement panel');
  c.ok(/how (it is|this is|the \w+ is) calculated|calculated (as|from|by)|formula/i.test(t), 'how it is calculated is shown'); return c.failures; });

const ACT = /\b(click|open|start|pick|choose|select|press|tap|go to|add|review|check|track|set|use)\b/i;
spec('REQ-014', async (page, a) => { const c = checks(); const s = (a.stops || []).map((x) => norm(String(x).replace(CHROME, ' ')));
  c.ok(s.length > 0, 'the tour has stops'); c.ok(s.length > 0 && s.every((x) => ACT.test(x)), 'each stop names an action'); c.ok(s.every((x) => /\b(then|next|after that|when done|continue)\b/i.test(x)), 'each stop names the next action');
  c.ok(/side panel|panel/i.test(s.join(' ')), 'a stop explains the side panel'); c.ok(/choice|option|choose|pick/i.test(s.join(' ')), 'a stop explains the choices'); c.ok(!JARGON.test(s.join(' ')), 'plain words only'); return c.failures; });

spec('REQ-015', async (page, a) => { const c = checks(); const q = page.locator('[data-section-help]'); const n = await q.count(); c.ok(n > 0, `the section ${a.hash} has a tiny help icon`);
  if (n) { await q.first().click().catch(() => {}); await page.waitForTimeout(500); c.ok((await page.locator('[data-tour-step]').count()) > 0, `the help icon on ${a.hash} opens that section's tour`); } return c.failures; });

spec('REQ-018', async (page, a) => { const c = checks(); const s = (a.stops || []).map((x) => norm(String(x).replace(CHROME, ' '))); const w = `${a.surface}:`; c.ok(s.length > 0, `${w} the tour has stops`);
  c.ok(!JARGON.test(s.join(' ')), `${w} every stop is in business words`); c.ok(s.length > 0 && s.every((x) => ACT.test(x)), `${w} every stop says what to do`);
  c.ok(/\b(start|begin|first)\b/i.test(s.join(' ')), `${w} the tour says where to start`); c.ok(/\b(track|follow|monitor|progress|measure)\b/i.test(s.join(' ')), `${w} the tour says how to track`); return c.failures; });

spec('REQ-021', async (page) => { const c = checks(); const dm = page.locator('[data-data-management]').first(); if (!(await dm.count())) { c.ok(false, 'the Data Management panel is open'); return c.failures; }
  const colBtn = dm.getByRole('button', { name: /column/i }).first(); c.ok(await colBtn.count() > 0, 'the per-table column filter step is offered'); if (!(await colBtn.count())) return c.failures; await colBtn.click(); await page.waitForTimeout(300);
  const box = dm.getByRole('checkbox').first(); c.ok(await box.count() > 0, 'the leave-out list has checkboxes'); if (!(await box.count())) return c.failures;
  const out0 = await dm.locator('[data-left-out-column]').count(); await box.check(); await page.waitForTimeout(300); c.ok(await box.isChecked(), 'the column ticks'); c.ok((await dm.locator('[data-left-out-column]').count()) === out0 + 1, 'the leave-out list gains that column');
  const nx = dm.getByRole('button', { name: /^(Next|Continue)/ }).first(); c.ok(await nx.count() > 0, 'a Next step leads to the row filter'); if (!(await nx.count())) return c.failures; await nx.click(); await page.waitForTimeout(300);
  c.ok(/row/i.test(await dm.innerText()) && !(await box.isVisible().catch(() => false)), 'the row filter is the second step, after the column step'); return c.failures; });

spec('REQ-052', async (page) => { const c = checks(); const rows = () => page.locator('[data-row]').count(); const n0 = await rows(); c.ok(n0 >= 2, 'at least two records to merge'); if (n0 < 2) return c.failures;
  await page.locator('[data-row]').nth(0).locator('input[type=checkbox]').check(); await page.locator('[data-row]').nth(1).locator('input[type=checkbox]').check(); const m = page.getByRole('button', { name: /^Merge/ }).first(); c.ok(await m.count() > 0, 'a Merge action exists'); if (!(await m.count())) return c.failures;
  await m.click(); await page.waitForTimeout(400); const n1 = await rows(); c.ok(n1 === n0 - 1, `merging two records leaves one group row (${n0} to ${n1})`);
  const g = page.locator('[data-row][data-merged], [data-row][data-group]').first(); c.ok(await g.count() > 0, 'the merged group row is marked'); if (await g.count()) { c.ok(await g.getByRole('button').count() > 0, 'the group row has row actions'); await g.click(); await page.waitForTimeout(300); }
  const u = page.locator('[data-unmerge]').or(page.getByRole('button', { name: /Unmerge/ })).first(); c.ok(await u.count() > 0, 'the row drawer offers Unmerge'); if (await u.count()) { await u.click(); await page.waitForTimeout(400); c.ok((await rows()) === n0, `Unmerge restores the rows (${await rows()} of ${n0})`); } return c.failures; });

spec('REQ-060b', async (page, a) => { const c = checks(); const own = (rows, who) => rows.every((r) => String(r[a.field]) === who); const ids = (rows) => new Set(rows.map((r) => JSON.stringify(r)));
  c.ok(a.u1.length > 0 && a.u2.length > 0, 'both users get rows'); c.ok(own(a.u1, a.user1), `every row user 1 sees is theirs (field ${a.field})`); c.ok(own(a.u2, a.user2), `every row user 2 sees is theirs (field ${a.field})`);
  c.ok([...ids(a.u1)].every((r) => !ids(a.u2).has(r)), 'the two users share no row'); c.ok(!/delta[- ]only|fallback/i.test(a.text || ''), 'no Delta-only fallback for per-user data'); return c.failures; });

export const gapText = async (page) => norm(await page.locator('main').getByText(/gap|short of|behind|ahead of|to go/i).first().innerText().catch(() => ''));
spec('REQ-061', async (page, a) => { const c = checks(); const gap = await gapText(page);
  c.ok(!(a.bad || []).length, `save succeeded, no 5xx (${(a.bad || []).join(',')})`); c.ok(/saved/i.test(await txt(page)), 'a saved confirmation shows'); c.ok(!!gap, 'a gap line is shown'); c.ok(!!gap && gap !== norm(a.before) && numsOf(gap).join() !== numsOf(a.before).join(), `the gap line changed ("${norm(a.before).slice(0, 40)}" to "${gap.slice(0, 40)}")`); return c.failures; });

export function xlsxRows(buf) {
  const dir = mkdtempSync(join(tmpdir(), 'x-')); const f = join(dir, 'a.xlsx'); writeFileSync(f, buf);
  const py = `
import zipfile,re,sys,json
z=zipfile.ZipFile(sys.argv[1]); n=z.namelist()
ss=[re.sub(r'<[^>]+>','',s) for s in re.findall(r'<si>(.*?)</si>',z.read('xl/sharedStrings.xml').decode(),re.S)] if 'xl/sharedStrings.xml' in n else []
def col(r):
    s=re.match(r'[A-Z]+',r).group(0); v=0
    for ch in s: v=v*26+ord(ch)-64
    return v-1
out=[]
for nm in sorted(x for x in n if re.match(r'xl/worksheets/sheet\\d+\\.xml$',x)):
    rows=[]
    for rm in re.finditer(r'<row [^>]*>(.*?)</row>',z.read(nm).decode(),re.S):
        r=[]
        for m in re.finditer(r'<c ([^>]*?)(?:/>|>(.*?)</c>)',rm.group(1),re.S):
            at=m.group(1); body=m.group(2) or ''; v=re.search(r'<v>(.*?)</v>',body); t=re.search(r' t="(\\w+)"',' '+at); i=re.search(r'<t[^>]*>(.*?)</t>',body,re.S); ref=re.search(r'r="([A-Z]+\\d+)"',at)
            val=(ss[int(v.group(1))] if t and t.group(1)=='s' and v else (v.group(1) if v else (i.group(1) if i else '')))
            c=col(ref.group(1)) if ref else len(r)
            while len(r)<c: r.append('')
            r.append(val)
        rows.append(r)
    out.append(rows)
print(json.dumps(out))
`;
  return JSON.parse(execFileSync('python3', ['-I', '-c', py, f], { encoding: 'utf8' }));
}

spec('REQ-076', async (page, a) => { const c = checks(); const levels = ['pillar', 'goal', 'objective']; const ok = (a.sheets || []).some((rows) => { const h = (rows[0] || []).map((x) => norm(x).toLowerCase()); const idx = levels.map((l) => h.indexOf(l)); if (idx.some((i) => i < 0) || new Set(idx).size !== idx.length) return false; return rows.slice(1).some((r) => idx.every((i) => norm(r[i] || '') !== '')); });
  c.ok(ok, 'a sheet has one column each for pillar, goal and objective, filled on at least one use case row'); return c.failures; });

spec('REQ-078/096/451-status_(FX-34b)', async (page, a) => { const c = checks(); const t = await txt(page);
  if (a.stage === 'value') { c.ok(/\bsaved\b/i.test(t), 'the saved kind is shown'); c.ok(/\b(hours?|time|risk|percent|%|count|capacity)\b/i.test(t.replace(/\bsaved\b/gi, '')), 'a non-money kind is shown'); }
  else c.ok(/\b\d+ MVPs?\b/i.test(t), `the MVP count shows on ${a.surface}`); return c.failures; });

spec('REQ-081', async (page) => { const c = checks(); const m = norm(await page.locator('main').first().innerText().catch(() => ''));
  const ch = page.locator('svg:has(path), svg:has(rect), canvas').filter({ hasNot: page.locator('[role=button]') }); let big = 0; for (const e of await ch.all()) { const b = await e.boundingBox(); const marks = await e.locator('path, rect, circle, line').count(); if (b && b.width > 100 && b.height > 60 && (marks >= 3 || (await e.evaluate((x) => x.tagName)) === 'CANVAS')) big += 1; }
  c.ok(big > 0, 'the plan vs actuals chart renders with data marks'); c.ok((await page.locator('[data-forecast-review], section:has(h2:text-matches("forecast", "i")), section:has(h3:text-matches("forecast", "i"))').count()) > 0, 'the forecast review panel renders');
  c.ok(!/error|something went wrong|failed/i.test(m.slice(0, 600)), 'no error shown'); return c.failures; });
