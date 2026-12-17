// C94-GENIE-RELATED-LLMCALLS + C94-GENIE-TABLELIST-GATE, Ask box of a built use-case App. Spec lines (brief walkgenie4, verbatim):
// "On a use-case page's Ask box at 1440x900 and 1280x800: (a) 3 questions using the page's own list and table words: each answered with one model call (show it from the server log or trace); (b) 3 off-topic questions: each refused; (c) the table list gate works as on fixchip403c."
// Usage: --genapp <built App URL> --related "q1|q2|q3" --offtopic "q1|q2|q3". The one-model-call proof is the server log line [AGENT-TOPIC FIRED] ... by=rule|chip (no topic model call); read it from the App log after the walk.
import { checks, main } from './rowwalk.mjs';
export const GATE_403 = /does not list the tables it reads/i;
export const REFUSED = /off[- ]topic|outside (?:of )?(?:this|the)|can'?t help|cannot help|only (?:answer|help)|not (?:about|related)|unrelated|doesn'?t (?:match|relate)/i;
export const FAILED = /could not answer|couldn'?t answer|something went wrong|error/i;
// Pure verdict over the recorded turns [{q, kind: 'related'|'off', text, status}]: a missing turn is a failure.
export function askProblems(turns, want = 3) {
  const f = [];
  for (const kind of ['related', 'off']) {
    const t = turns.filter((x) => x.kind === kind);
    if (t.length < want) f.push(`${kind}: ${t.length} of ${want} questions were answered or refused`);
    for (const x of t) {
      const text = String(x.text || '').trim();
      if (GATE_403.test(text) || x.status === 403) f.push(`${kind} "${x.q}": the table list gate refused (403): ${text.slice(0, 120)}`);
      else if (!text) f.push(`${kind} "${x.q}": no reply`);
      else if (kind === 'related' && (REFUSED.test(text) || FAILED.test(text))) f.push(`related "${x.q}": refused or failed: ${text.slice(0, 120)}`);
      else if (kind === 'off' && !REFUSED.test(text)) f.push(`off "${x.q}": not refused: ${text.slice(0, 120)}`);
    }
  }
  return f;
}
const list = (s) => String(s || '').split('|').map((q) => q.trim()).filter(Boolean);
async function ask(page, q, kind) {
  const status = [];
  const on = (r) => { if (/\/api\//.test(r.url()) && r.status() === 403) status.push(403); };
  page.on('response', on);
  await page.locator('button[data-ask]').first().click();
  const box = page.getByPlaceholder('Ask a question about this').first();
  await box.fill(q);
  const before = (await page.locator('body').innerText()).length;
  await page.locator('form.ask-box button[type=submit]').click();
  await page.waitForFunction((n) => document.body.innerText.length > n + 20, before, { timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(8000);
  page.off('response', on);
  const text = await page.locator('[data-answer], .answer, .g-answer, .ask-answer, [role=log]').last().innerText().catch(async () => (await page.locator('body').innerText()).slice(before ? -600 : 0));
  return { q, kind, text, status: status[0] || 200 };
}
export const spec = {
  id: 'C94_genie_ask', title: 'Ask box: related questions answered, off-topic refused, table list gate open', needs: ['genapp', 'related', 'offtopic'],
  route: () => '/',
  async steps(page, a) {
    await page.goto(a.genapp, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(6000);
    a.turns = [];
    for (const q of list(a.related)) a.turns.push(await ask(page, q, 'related'));
    for (const q of list(a.offtopic)) a.turns.push(await ask(page, q, 'off'));
    for (const t of a.turns) console.log('TURN', t.kind, JSON.stringify(t.q), t.status, JSON.stringify(String(t.text).replace(/\s+/g, ' ').slice(0, 200)));
  },
  async expect(page, a) { const c = checks(); c.ok(!!(a.turns || []).length, 'no question was asked'); return [...c.failures, ...askProblems(a.turns || [])]; },
};
main(spec, import.meta.url);
