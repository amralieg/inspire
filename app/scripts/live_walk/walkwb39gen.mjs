// wb39r3: REQ-534 (term chips + explainer), REQ-535 (Ask Genie column + guided answer), REQ-536 (agent text fields and tiers), REQ-537 (One by one wizard), REQ-539 (focus spec drives the wizard) on the generated use-case App. Rows print "ROWRES <id> PASS|FAIL <evidence>" in walk.log.
import { checks, main } from './rowwalk.mjs';
const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;
const say = (vp, id, c0, ev) => console.log(`ROWRES ${id}_${vp} ${c0.failures.length ? 'FAIL' : 'PASS'} ${ev} ${c0.failures.join(' | ')}`);
export const spec = {
  id: 'wb39gen', title: 'wb39 generated App rows 534 535 536 537 539', needs: [],
  route: () => '/',
  async steps(page) {
    const vp = `${page.viewportSize().width}`; const seen = { jsons: [] };
    page.on('response', async (r) => { try { const u = r.url(); if (!/\/api\//.test(u)) return; const t = await r.text(); if (/focus_spec|"headline"|"tier"/.test(t)) seen.jsons.push({ u: u.split('/api/')[1].slice(0, 60), t: t.slice(0, 400000) }); } catch {} });
    await page.goto(page.url().split('#')[0] + '#/ai046uc001/work', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(7000);
    // REQ-537 / 534 / 539: One by one
    const c37 = checks(), c34 = checks(), c39 = checks(); let ev37 = '', ev34 = '', ev39 = '';
    try {
      await page.getByRole('button', { name: 'One by one' }).first().click(); await page.waitForTimeout(4000);
      const f = page.locator('[data-focus]').first();
      c37.ok(await f.count() === 1, 'no [data-focus] wizard after clicking One by one');
      const count = (await page.locator('[data-focus-count]').first().innerText().catch(() => '')).trim();
      const dots = await page.locator('[data-focus-dots] [data-dot]').count();
      const q = (await page.locator('[data-focus-question]').first().innerText().catch(() => '')).trim();
      const line = (await page.locator('[data-focus-line]').first().innerText().catch(() => '')).trim();
      c37.ok(/Item 1 of \d+/.test(count), `count text "${count}"`);
      c37.ok(dots >= 2 && dots <= 5, `${dots} step dots, want 2 to 5`);
      c37.ok(q.length > 5 && !/undefined/.test(q + line), `question "${q}" line "${line}"`);
      c37.ok(await page.locator('[data-focus-visual]').count() > 0, 'no focus visual (graphic) on step 1');
      c37.ok(await page.locator('[data-focus-answer],[data-focus-decide]').count() > 0, 'no decide/answer controls');
      ev37 = `count="${count}" dots=${dots} q="${q.slice(0, 60)}"`;
      await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/shots/REQ-537_${vp}.png` }).catch(() => {});
      // REQ-534: term chips open an animated explainer, Esc closes
      const chips = await page.locator('[data-term-chip]').count(); c34.ok(chips > 0, 'no [data-term-chip] in the wizard step');
      if (chips) {
        await page.locator('[data-term-chip]').first().click(); await page.waitForTimeout(1200);
        const ex = page.locator('[data-explainer]').first();
        c34.ok(await ex.isVisible().catch(() => false), 'Explainer dialog not visible after chip click');
        const svg = await ex.locator('svg').count().catch(() => 0); c34.ok(svg > 0, 'Explainer has no SVG graphic');
        await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/shots/REQ-534_${vp}.png` }).catch(() => {});
        await page.keyboard.press('Escape'); await page.waitForTimeout(600);
        c34.ok(await page.locator('[data-explainer]').count() === 0, 'Esc did not close the Explainer');
        ev34 = `chips=${chips} svg=${svg}`;
      }
      // step through with Next if present (max 5 steps)
      const nextBtn = page.getByRole('button', { name: /^Next|Skip|Continue/ }).first(); ev37 += ` nextBtn=${await nextBtn.count()}`;
      // REQ-539: the wizard renders the agent's focus_spec: a response carries it, steps 2-5, each with question and visual block
      const fs = seen.jsons.map((j) => { try { const m = j.t.match(/"focus_spec"\s*:\s*(\{[\s\S]*)/); return m ? { u: j.u, raw: m[1].slice(0, 300) } : null; } catch { return null; } }).filter(Boolean)[0];
      c39.ok(!!fs, 'no API response carried focus_spec'); ev39 = fs ? `focus_spec in ${fs.u}: ${fs.raw.slice(0, 120)}` : '';
      const ids = await page.locator('[data-focus-step]').evaluateAll((els) => els.map((e) => e.getAttribute('data-step-id')));
      c39.ok(ids.length >= 1, 'no step id rendered'); ev39 += ` rendered step ids ${ids.join(',')}`;
      // switch to all records
      await page.getByRole('button', { name: 'All records' }).first().click(); await page.waitForTimeout(2500);
      c37.ok(await page.locator('[data-focus]').count() === 0, 'All records did not leave the wizard'); ev37 += ' all-records ok';
    } catch (e) { c37.failures.push('step threw ' + String(e.message).split('\n')[0].slice(0, 160)); }
    say(vp, 'REQ-537', c37, ev37); say(vp, 'REQ-534', c34, ev34); say(vp, 'REQ-539', c39, ev39);
    // REQ-536: agent text fields and tiers (from the API) and the tier counts on the page
    const c36 = checks(); let ev36 = '';
    try {
      const heads = []; let tiers = {};
      for (const j of seen.jsons) { for (const m of j.t.matchAll(/"headline"\s*:\s*"([^"]*)"/g)) heads.push(m[1]); for (const m of j.t.matchAll(/"tier"\s*:\s*"([^"]*)"/g)) tiers[m[1]] = (tiers[m[1]] || 0) + 1; }
      c36.ok(heads.length > 0, 'no headline field in any API response'); c36.ok(heads.every((h) => words(h) <= 12), `headline over 12 words: "${heads.find((h) => words(h) > 12)}"`);
      const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
      const m = body.match(/Open\s*(\d+)\s*Send\s*(\d+)\s*Skip\s*(\d+)\s*Could not be checked\s*(\d+)\s*Mine\s*(\d+)\s*All\s*(\d+)/);
      c36.ok(!!m, 'tier tab counts not found'); if (m) { c36.ok(+m[1] + +m[2] + +m[3] + +m[4] === +m[6], `tabs ${m.slice(1).join('/')}: parts do not sum to All`); }
      ev36 = `headlines=${heads.length} maxWords=${Math.max(0, ...heads.map(words))} tiers=${JSON.stringify(tiers)} tabs=${m ? m.slice(1).join('/') : 'n/a'}`;
      await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/shots/REQ-536_${vp}.png` }).catch(() => {});
    } catch (e) { c36.failures.push('step threw ' + String(e.message).split('\n')[0].slice(0, 160)); }
    say(vp, 'REQ-536', c36, ev36);
    // REQ-535: Ask Genie column and guided answer
    const c35 = checks(); let ev35 = '';
    try {
      await page.goto(page.url().split('#')[0] + '#/ai046uc001/genie', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(6000);
      const g = await page.evaluate(() => { const i = document.querySelector('textarea,input[placeholder*="Ask"]'); const s = [...document.querySelectorAll('button')].find((b) => /^Send$/.test(b.textContent.trim())); const r = i?.getBoundingClientRect(), t = s?.getBoundingClientRect(); return { iw: r && Math.round(r.width), iy: r && Math.round(r.y + r.height / 2), sy: t && Math.round(t.y + t.height / 2), sx: t && Math.round(t.x), ix: r && Math.round(r.x), vw: innerWidth }; });
      c35.ok(g.iw && g.iw <= 780, `input width ${g.iw} over 780`); c35.ok(g.sy !== undefined && Math.abs(g.iy - g.sy) < 30, `Send not on the input line (${g.iy} vs ${g.sy})`);
      const sug = page.getByRole('button', { name: /^What share of sets/ }).first(); await sug.click(); await page.waitForTimeout(500);
      await page.getByRole('button', { name: 'Send' }).first().click().catch(() => {});
      const t0 = Date.now(); while (Date.now() - t0 < 150000 && await page.locator('[data-guided]').count() === 0) await page.waitForTimeout(3000);
      const guided = await page.locator('[data-guided]').count(); c35.ok(guided > 0, 'no [data-guided] answer within 150 s');
      let titles = [];
      if (guided) { for (let i = 0; i < 6; i++) { titles.push(((await page.locator('[data-guide-step]').first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 60)); const nb = page.locator('.gd-nav').getByRole('button', { name: 'Next' }); if (await nb.isDisabled().catch(() => true)) break; await nb.click(); await page.waitForTimeout(400); } }
      c35.ok(titles.length === 5 && /Look/i.test(titles[0]) && /see/i.test(titles[1]) && /mean/i.test(titles[2]) && /Do this/i.test(titles[3]) && /check/i.test(titles[4]), `guided steps ${JSON.stringify(titles)}`);
      ev35 = `input=${g.iw}px sendY=${g.sy} inputY=${g.iy} guided=${guided} steps=${JSON.stringify(titles)}`;
      await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/shots/REQ-535_${vp}.png` }).catch(() => {});
    } catch (e) { c35.failures.push('step threw ' + String(e.message).split('\n')[0].slice(0, 160)); }
    say(vp, 'REQ-535', c35, ev35);
    spec.fail = [c37, c34, c39, c36, c35].flatMap((c) => c.failures);
  },
  async expect() { return spec.fail || []; },
};
main(spec, import.meta.url);
