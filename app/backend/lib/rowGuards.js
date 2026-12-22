
const lifecycleLeftovers = (before, after) => {
  const keep = new Set(before);
  return after.filter((r) => !keep.has(r) && r.running !== false).map((r) => r.id || r).sort();
};


const moneyByCurrency = (rows) => rows.reduce((acc, r) => {
  if (r.amount == null || !r.currency) return acc;
  acc[r.currency] = (acc[r.currency] || 0) + Number(r.amount);
  return acc;
}, {});
const moneyReconciles = (appRows, genieByCurrency) => {
  const app = moneyByCurrency(appRows);
  const keys = new Set([...Object.keys(app), ...Object.keys(genieByCurrency)]);
  return [...keys].every((k) => Math.abs((app[k] || 0) - (genieByCurrency[k] || 0)) < 0.005);
};


const resolveGrouping = (vibe, planned) => (vibe && vibe.grouping ? vibe.grouping : planned);


const grantTargetLabel = (app) => (app && app.servicePrincipal ? 'the App identity ' + app.servicePrincipal : 'the App identity');


const groupingForBuild = (asked, computed) => (asked && asked !== 'all' ? asked : computed);


const cleanGenieAnswer = (text) => {
  const noPrefix = String(text).replace(/^\s*Asked Genie:[^\n]*\n?/i, '');
  return noPrefix.split('\n').filter((l) => !/\S\t\S/.test(l)).join('\n').trim();
};
const headersMatch = (headers, row) => headers.length === row.length;


const repairKeepsGrouping = (chosen, repaired) => (chosen && repaired !== chosen ? chosen : repaired);


const nameHits = (files, deny) => {
  const out = [];
  Object.entries(files).forEach(([file, text]) => deny.forEach((n) => {
    if (String(text).toLowerCase().includes(n.toLowerCase())) out.push(file);
  }));
  return [...new Set(out)].sort();
};


const historyNameHits = (commits, deny) => commits
  .filter((c) => deny.some((n) => (c.message + '\n' + c.diff).toLowerCase().includes(n.toLowerCase())))
  .map((c) => c.sha);


const tableAccess = (read) => (read && read.ok && !read.error ? 'Accessible' : 'Not accessible');


const preflightRefusals = (sources) => sources.filter((s) => !s.readable).map((s) => s.name).sort();


const deployBlocked = (required, granted) => {
  const have = new Set(granted);
  const missing = required.filter((g) => !have.has(g)).sort();
  return { blocked: missing.length > 0, missing };
};

module.exports = { lifecycleLeftovers, moneyByCurrency, moneyReconciles, resolveGrouping, grantTargetLabel, groupingForBuild, cleanGenieAnswer, headersMatch, repairKeepsGrouping, nameHits, historyNameHits, tableAccess, preflightRefusals, deployBlocked };
