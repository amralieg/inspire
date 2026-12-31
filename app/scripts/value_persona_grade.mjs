// REQ-594j (decision 3A): the senior principal consultant persona is an OFFLINE grader, run before each rc, never a runtime round.
// Usage: DATABRICKS_HOST=... DATABRICKS_TOKEN=... node scripts/value_persona_grade.mjs <fixture.json|run-export.json>... (no argument: every fixture)
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const RUBRIC = [
  { id: 'top_value', question: 'Are the top use cases the ones a board would fund first?', weight: 20 },
  { id: 'value_math', question: 'Does each value follow from stated volume x rate x uplift, with data-read terms marked?', weight: 20 },
  { id: 'plausibility', question: 'Is each amount and the total plausible against the business size?', weight: 15 },
  { id: 'mvp_works', question: 'Would the MVP run on the named tables and show the KPI?', weight: 15 },
  { id: 'story', question: 'Do the docs tell a story an executive repeats: problem, value, proof, ask?', weight: 15 },
  { id: 'deal_ready', question: 'Would you guarantee the deal closes on this pack?', weight: 15 },
];
export const PASS_BAR = 80;
const WEAK_BELOW = 50;

export const PILLARS = {
  top_value: ['top_value'],
  value_accuracy: ['value_math', 'plausibility'],
  working_mvps: ['mvp_works'],
  story: ['story', 'deal_ready'],
};
export const PILLAR_BAR = 70;

export function verdictOf(scores) {
  const total = RUBRIC.reduce((s, c) => s + c.weight, 0);
  const got = (id) => Number(scores?.[id]) || 0;
  const score = Math.round((RUBRIC.reduce((s, c) => s + c.weight * got(c.id), 0) / total) * 100) / 100;
  const weak = RUBRIC.filter((c) => got(c.id) < WEAK_BELOW).map((c) => c.id);
  const pillars = Object.fromEntries(Object.entries(PILLARS).map(([name, ids]) => {
    const parts = RUBRIC.filter((c) => ids.includes(c.id));
    const sum = parts.reduce((s, c) => s + c.weight, 0);
    return [name, Math.round((parts.reduce((s, c) => s + c.weight * got(c.id), 0) / sum) * 100) / 100];
  }));
  const weakPillars = Object.keys(pillars).filter((name) => pillars[name] < PILLAR_BAR);
  return { score, pass: score >= PASS_BAR && weak.length === 0 && weakPillars.length === 0, weak, pillars, weakPillars };
}

export function gradeMessages(fixture) {
  const system = 'You are a senior principal consultant at a top strategy firm. You review an AI-generated use case portfolio before it goes to a customer board. '
    + 'Score each criterion from 0 to 100 and reply with JSON only: {"scores": {<id>: <0-100>}, "notes": {<id>: "<one sentence>"}}. '
    + `Criteria: ${RUBRIC.map((c) => `${c.id} (${c.question})`).join('; ')}. `
    + 'The explicit user input (business, strategy goals, stated figures) wins over your own assumptions; judge the pack against it, not against what you would have chosen.';
  return [{ role: 'system', content: system }, { role: 'user', content: JSON.stringify(fixture) }];
}

// Newer chat models refuse temperature (HTTP 400), so the body carries only the messages.
export const gradeBody = (fixture) => ({ messages: gradeMessages(fixture) });

export async function call(host, token, path, init) {
  const res = await fetch(`${host}${path}`, { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status} ${(await res.text().catch(() => '')).split(token).join('***').slice(0, 300)}`);
  return res.json();
}

// A reasoning model answers with a list of blocks (reasoning first, then text): only the text parts are the reply (same reader as the App's chat calls).
export const answerText = (out) => createRequire(import.meta.url)('../backend/lib/appFeedback.js').replyContent(out);

// Q5 A: the workspace's strongest served model (the roster's first), through the serving API.
async function grade(fixture, host, token) {
  const { rosterOrder } = createRequire(import.meta.url)('../backend/lib/modelRoster.js');
  const { endpoints = [] } = await call(host, token, '/api/2.0/serving-endpoints');
  const [model] = rosterOrder(endpoints);
  if (!model) throw new Error('no chat endpoint is served in this workspace');
  const out = await call(host, token, `/serving-endpoints/${model}/invocations`, { method: 'POST', body: JSON.stringify(gradeBody(fixture)) });
  const text = answerText(out);
  const parsed = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  return { model, ...verdictOf(parsed.scores), notes: parsed.notes || {} };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const host = String(process.env.DATABRICKS_HOST || '').replace(/\/$/, '');
  const token = process.env.DATABRICKS_TOKEN;
  if (!host || !token) { console.error('Set DATABRICKS_HOST and DATABRICKS_TOKEN'); process.exit(2); }
  const dir = join(dirname(fileURLToPath(import.meta.url)), 'value_persona_fixtures');
  const files = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => join(dir, f));
  let failed = 0;
  for (const f of files) {
    const v = await grade(JSON.parse(readFileSync(f, 'utf8')), host, token);
    if (!v.pass) failed += 1;
    console.log(`${v.pass ? 'PASS' : 'FAIL'} ${f} score ${v.score} weak [${v.weak.join(', ')}] pillars below bar [${v.weakPillars.join(', ')}] model ${v.model}`);
  }
  process.exit(failed ? 1 : 0);
}
