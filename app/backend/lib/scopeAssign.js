// REQ-587 G4 (App side): map the person's own use cases to the domains and tables of the plan.
//   POST /api/inspire/usecases/assign { use_cases: [{ ref, text }], domains: [{ name, tables, subdomains }] }
//   Answers { use_cases: [{ ref, domain, tables, reason }] }, one entry per input ref, in input order.
//   A use case the data cannot support gets domain null, no tables and the reason "No supporting data"; it is never forced into a domain.
//   The model sees domain names, subdomain names and table names only. A table or domain it invented is dropped in code.
// deps: { requireToken, chatModel(req, messages, maxTokens) -> { endpoint, got } | { reason } }  (the same as scopeDomains)
const { askJson, failure, text } = require('./scopeDomains');

const UNPLACED_REASON = 'No supporting data';
const USE_CASES_MAX = 200;
const CHUNK = 40;
const TEXT_MAX = 400;
const MODEL_TOKENS = 6000;
const REASON_MAX = 200;

function messages(domains, chunk) {
  const system = [
    'You map business use cases to the data that supports them. You see domain, subdomain and table names only, never data rows.',
    'For each use case pick the one domain whose tables support it and list the tables from that domain it would use.',
    `If no table supports a use case, or it is not about data at all, answer domain null and an empty tables list. Never force a use case into a domain. Use only the domain and table names listed. Give a reason of at most ${REASON_MAX} characters.`,
    'Answer with JSON only, no other text, in this shape:',
    '{"use_cases":[{"ref":"as given","domain":"Domain or null","tables":["catalog.schema.table"],"reason":"short reason"}]}',
  ].join('\n');
  const dom = domains.map((d) => `Domain ${d.name}: ${d.subdomains.map((s) => `${s.name} [${s.tables.join(', ')}]`).join('; ') || d.tables.join(', ')}`);
  const uc = chunk.map((u) => `${u.ref} | ${u.text.slice(0, TEXT_MAX)}`);
  return [{ role: 'system', content: system }, { role: 'user', content: `${dom.join('\n')}\n\nUse cases (ref | text):\n${uc.join('\n')}` }];
}

const unplaced = (ref) => ({ ref, domain: null, tables: [], reason: UNPLACED_REASON });

function normalise(body) {
  const useCases = (Array.isArray(body.use_cases) ? body.use_cases : []).map((u) => ({ ref: text(u && u.ref), text: text(u && u.text) })).filter((u) => u.ref && u.text);
  if (!useCases.length) throw failure(400, 'use_cases are required.');
  if (useCases.length > USE_CASES_MAX) throw failure(400, `At most ${USE_CASES_MAX} use cases per request.`);
  const domains = (Array.isArray(body.domains) ? body.domains : []).map((d) => {
    const subdomains = (Array.isArray(d && d.subdomains) ? d.subdomains : []).map((s) => ({ name: text(s && s.name), tables: (Array.isArray(s && s.tables) ? s.tables : []).map(text).filter(Boolean) }));
    const tables = [...new Set([...(Array.isArray(d && d.tables) ? d.tables.map(text) : []), ...subdomains.flatMap((s) => s.tables)].filter(Boolean))];
    return { name: text(d && d.name), tables, subdomains };
  }).filter((d) => d.name && d.tables.length);
  if (!domains.length) throw failure(400, 'domains are required.');
  return { useCases, domains };
}

async function assign(deps, req) {
  const { useCases, domains } = normalise(req.body || {});
  const known = new Set(domains.flatMap((d) => d.tables));
  const byDomain = new Map(domains.map((d) => [d.name, d]));
  const answers = new Map();
  for (let i = 0; i < useCases.length; i += CHUNK) {
    const got = await askJson(deps, req, messages(domains, useCases.slice(i, i + CHUNK)), MODEL_TOKENS, 'use_cases', 'use cases');
    for (const a of got.use_cases) {
      const ref = text(a && a.ref);
      if (ref && !answers.has(ref)) answers.set(ref, a);
    }
  }
  return {
    use_cases: useCases.map(({ ref }) => {
      const a = answers.get(ref);
      const domain = a && byDomain.get(text(a.domain));
      const tables = domain ? [...new Set((Array.isArray(a.tables) ? a.tables : []).map(text).filter((t) => known.has(t)))] : [];
      if (!domain || !tables.length) return unplaced(ref);
      return { ref, domain: domain.name, tables, reason: text(a.reason).slice(0, REASON_MAX) };
    }),
  };
}

function registerScopeAssignRoute(app, deps, { requireToken } = deps) {
  app.post('/api/inspire/usecases/assign', requireToken, async (req, res) => {
    try { res.json(await assign(deps, req)); } catch (err) { res.status(err.status || 500).json({ error: err.status ? err.message : 'The use cases could not be matched.' }); }
  });
}

module.exports = { registerScopeAssignRoute, assign, UNPLACED_REASON };
