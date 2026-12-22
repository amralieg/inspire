const fs = require('node:fs');
const path = require('node:path');
const { routeParts, tokenSites } = require('../backend/test/support/routeScan');

const backend = path.join(__dirname, '..', 'backend');
const SP_TOKEN = /\b(appOwnToken|appTokenOf|appToken|appWriteTokenOf|spTokenCache|SERVICE_TOKEN)\b/;
const MIDDLEWARE = new Set(['requireToken', 'rejectUnsafeQueryPath', 'appOwnToken']);

const sources = () => ['server.js', 'implementRoutes.js', 'macroRoutes.js',
  ...fs.readdirSync(path.join(backend, 'lib')).filter((f) => f.endsWith('.js')).map((f) => `lib/${f}`)]
  .map((rel) => fs.readFileSync(path.join(backend, rel), 'utf8'));

const auditedRoutes = () => {
  const audit = fs.readFileSync(path.join(backend, 'test', 'req593a_identity.test.js'), 'utf8');
  return new Set([...audit.slice(audit.indexOf('const SP_ALLOWED')).matchAll(/^\s+'((?:GET|POST|PUT|PATCH|DELETE) [^']+)':/gm)].map((m) => m[1]));
};

const unaudited = (texts, listed) => [...new Set(texts.flatMap((t) => Object.entries(routeParts(t, MIDDLEWARE))
  .filter(([, parts]) => parts.some((p) => tokenSites(p, SP_TOKEN).length)).map(([k]) => k)))].filter((k) => !listed.has(k)).sort();

const issueRows = (routes) => routes.map((r) => `| ${r} uses the App token and is not on the audited list | issue | High |`);

if (require.main === module) {
  const rows = issueRows(unaudited(sources(), auditedRoutes()));
  if (rows.length) console.log(rows.join('\n'));
  process.exit(rows.length ? 1 : 0);
}

module.exports = { unaudited, issueRows, auditedRoutes, sources };
