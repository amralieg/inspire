// REQ-587 W6: the domain proposal.
//   POST /api/inspire/domains/propose { business_name, tables: [{ name, comment? }], add?: [domain name], domains?: [{ name, user_named, tables }] }
//        Asks the model to group the tables into one-word domains with two-word subdomains, from names and comments only (never data rows).
//        `add` are the person's manual domains (they must pass the shared rules; the model regroups the tables so each gets its tables and
//        subdomains); `domains` are the domains already on screen, kept by name. Answers { domains: [{ name, closest, tables, subdomains: [{ name, tables }] }] }.
//        Every name is checked by app/shared/domainRules.mjs (the ONE validator) and repaired in code; a table the model invented is dropped and
//        every real table is placed once.
// deps: { requireToken, chatModel(req, messages, maxTokens) -> { endpoint, got } | { reason } }
const { replyContent } = require('./appFeedback');
const { parseExactJson } = require('./exactJson');
const { within } = require('./answerWithin');
const LB = require('./launchBoard');
const { validateName, ruleText, DOMAIN_RULES, DOMAIN_TABLES_MAX: TABLES_MAX } = require('../../shared/domainRules.mjs');

const PROMPT_TABLE_MAX = 300;
const DEFAULT_BUDGET_MS = 45000; // one HTTP request: the Databricks Apps proxy cuts it at about 60 s
const MODEL_TOKENS = 8000;
const COMMENT_MAX = 160;
// C67-START-SYNC-ROUTES: the route answers inside the 3000 ms bar. The model call (seconds) runs on the launch board; the request waits PROPOSE_WAIT_MS for it,
// else answers 202 { state:'starting', launch_id } and the page's JSON write follows GET /api/run/launch/:id to the same body (or the same error).
const PROPOSE_WAIT_MS = 1500;

const text = (v) => (v == null ? '' : String(v).trim());
const failure = (status, error) => Object.assign(new Error(error), { status });

function messages(business, chunk, keep, add) {
  const { domain_count: count, subdomains_per_domain: perDomain } = DOMAIN_RULES;
  const system = [
    'You group Unity Catalog tables into business domains and subdomains. You see table names and comments only, never data rows.',
    `Rules: ${ruleText('domain')} ${ruleText('subdomain')} Between ${count.min} and ${count.max} domains, at most ${perDomain.max} subdomains per domain.`,
    'Name domains and subdomains with business terms, never technical ones. Put each table in exactly one subdomain. Refer to each table by its number from the list, never by its name.',
    keep.length ? `Keep these domains and use them when a table fits: ${keep.join(', ')}.` : '',
    add.length ? `The person asked for these domains. Each must appear and receive the tables that belong to it: ${add.join(', ')}.` : '',
    'Answer with JSON only, no other text, in this shape:',
    '{"domains":[{"name":"Domain","closest":"another domain it is most related to","subdomains":[{"name":"Two Words","tables":[1,2]}]}]}',
  ].filter(Boolean).join('\n');
  const lines = chunk.map((t, i) => `${i + 1} | ${t.name} | ${t.comment.slice(0, COMMENT_MAX)}`);
  return [{ role: 'system', content: system }, { role: 'user', content: `Business: ${business}\n\nTables (number | name | comment):\n${lines.join('\n')}` }];
}

// The ONE model call of the scope routes (domains/propose and usecases/assign): asks the model, parses the JSON object it answers with.
// `key` names the array the answer must carry; `what` is the plain word in the 502 text.
async function askJson(deps, req, msgs, maxTokens, key, what) {
  // BUG-C52-PROPOSE-502: one retry when the model gave nothing or an unparsable reply; a refusal (4xx, permission) is final.
  let reason = 'The model did not answer. Try again.';
  let bad = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const answer = await deps.chatModel(req, msgs, maxTokens);
    const got = answer && answer.got;
    if (got && got.ok === false && got.status >= 400 && got.status < 500) throw failure(502, reason);
    if (!got || got.ok === false) { reason = 'The model did not answer. Try again.'; bad = null; continue; }
    const body = text(replyContent(got.data)).replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const start = body.indexOf('{');
    const end = body.lastIndexOf('}');
    let parsed = null;
    if (start >= 0 && end > start) { try { parsed = parseExactJson(body.slice(start, end + 1)); } catch { parsed = null; } }
    if (parsed && Array.isArray(parsed[key])) return parsed;
    bad = body;
    reason = `The model did not return ${what}. Try again.`;
  }
  if (bad !== null) console.warn(`[scopeDomains] unparsable model reply: ${bad.replace(/\s+/g, ' ').slice(0, 200)}`);
  throw failure(502, reason);
}

// A name the model got wrong is repaired in code: the repaired form, else its first word(s).
function fitName(raw, kind, fallback) {
  const words = text(raw).replace(/[^\p{L}\p{M}\p{N}& ]/gu, ' ').split(/\s+/).filter(Boolean);
  const want = kind === 'subdomain' ? DOMAIN_RULES.subdomain.words : DOMAIN_RULES.domain.words;
  const sized = words.slice(0, want);
  while (kind === 'subdomain' && sized.length < want && fallback) sized.unshift(fallback);
  const attempt = sized.join(' ');
  const verdict = validateName(attempt, kind, false);
  if (verdict.valid) return attempt;
  const repaired = verdict.repaired && validateName(verdict.repaired, kind, false).valid ? verdict.repaired : '';
  return repaired || '';
}

// Merge the model's chunks and settle names and tables: only real tables, each once, valid names, no empty domain.
function settle(parts, real, keepNames) {
  const byName = new Map();
  const placed = new Set();
  const kept = new Set(keepNames);
  for (const part of parts) {
    for (const d of part.domains) {
      const name = kept.has(text(d && d.name)) ? text(d.name) : fitName(d && d.name, 'domain');
      if (!name) continue;
      const dom = byName.get(name) || { name, closest: '', subdomains: new Map() };
      byName.set(name, dom);
      dom.closest = dom.closest || text(d.closest);
      for (const s of Array.isArray(d.subdomains) ? d.subdomains : []) {
        const sub = fitName(s && s.name, 'subdomain', name);
        if (!sub) continue;
        const list = dom.subdomains.get(sub) || [];
        for (const t of Array.isArray(s.tables) ? s.tables : []) {
          const table = text(t);
          if (real.has(table) && !placed.has(table)) { placed.add(table); list.push(table); }
        }
        dom.subdomains.set(sub, list);
      }
    }
  }
  const domains = [...byName.values()].map((d) => ({ name: d.name, closest: d.closest,
    subdomains: [...d.subdomains].filter(([, tables]) => tables.length).map(([name, tables]) => ({ name, tables })) })).filter((d) => d.subdomains.length);
  const left = [...real].filter((t) => !placed.has(t));
  if (left.length) {
    const home = domains.reduce((best, d) => (!best || d.subdomains.length > best.subdomains.length ? d : best), null);
    if (!home) throw failure(502, 'The model did not place any table. Try again.');
    home.subdomains[0].tables.push(...left);
  }
  return domains.map((d) => ({ ...d, tables: d.subdomains.flatMap((s) => s.tables) }));
}

async function propose(deps, req) {
  const body = req.body || {};
  const business = text(body.business_name);
  const tables = (Array.isArray(body.tables) ? body.tables : []).map((t) => ({ name: text(t && t.name), comment: text(t && t.comment) })).filter((t) => t.name);
  if (!tables.length) throw failure(400, 'tables are required.');
  if (tables.length > TABLES_MAX) throw failure(400, `At most ${TABLES_MAX} tables per request.`);
  const add = (Array.isArray(body.add) ? body.add : []).map(text).filter(Boolean);
  for (const name of add) {
    const verdict = validateName(name, 'domain', false);
    if (!verdict.valid) throw failure(400, `"${name}" is not a valid domain name (${ruleText('domain')}).`);
  }
  const keep = (Array.isArray(body.domains) ? body.domains : []).map((d) => text(d && d.name)).filter(Boolean);
  const keepNames = [...keep, ...add];
  const real = new Set(tables.map((t) => t.name));
  const parts = [];
  // RC7W-W1b-02: past the time budget no new model call starts; the chunks not asked yet come back as `remaining` for a follow-up call.
  const startedAt = Date.now();
  const budget = Number(body.budget_ms) > 0 ? Number(body.budget_ms) : DEFAULT_BUDGET_MS;
  let asked = 0;
  for (let i = 0; i < tables.length; i += PROMPT_TABLE_MAX) {
    const seen = new Set([...keepNames, ...parts.flatMap((p) => p.domains.map((d) => text(d && d.name)))].filter(Boolean));
    const chunk = tables.slice(i, i + PROMPT_TABLE_MAX);
    if (Date.now() - startedAt >= budget) break;
    let part;
    try {
      part = await within(askJson(deps, req, messages(business, chunk, [...seen].filter((n) => !add.includes(n)), add), MODEL_TOKENS, 'domains', 'domains'), budget - (Date.now() - startedAt));
    } catch (err) { if (err.message === 'budget') break; throw err; }
    // The model answers with the list numbers (a full three-part name per table overran its output limit); a number becomes its table name.
    for (const d of part.domains) for (const s of (d && Array.isArray(d.subdomains) ? d.subdomains : [])) if (s && Array.isArray(s.tables)) s.tables = s.tables.map((t) => (chunk[Number(t) - 1] || { name: t }).name);
    parts.push(part);
    asked += chunk.length;
  }
  const remaining = tables.slice(asked).map((t) => t.name);
  if (remaining.length) {
    const placedNow = new Set(tables.slice(0, asked).map((t) => t.name));
    return { domains: parts.length ? settle(parts, placedNow, keepNames) : [], partial: true, remaining,
      partial_note: `Stopped at the time budget (${Math.round(budget / 1000)} s). ${remaining.length} tables are not placed yet; ask again with them.` };
  }
  return { domains: settle(parts, real, keepNames) };
}

function registerScopeDomainsRoute(app, deps, { requireToken } = deps) {
  app.post('/api/inspire/domains/propose', requireToken, LB.answered('domains-propose', async (req, res) => {
    try { res.json(await propose(deps, req)); } catch (err) { res.status(err.status || 500).json({ error: err.status ? err.message : 'The domains could not be proposed.' }); }
  }, undefined, { waitMs: PROPOSE_WAIT_MS }));
}

module.exports = { PROPOSE_WAIT_MS, registerScopeDomainsRoute, propose, settle, fitName, askJson, failure, text };
