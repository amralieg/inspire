// Walk CLI argument parser (pure, no browser import so a node test can load it).
// "--key value", "--key=value" and a bare "--flag" (true) are read; a --session=ID submit once left session undefined (c104w81c1r6).
export function args(argv = process.argv.slice(2)) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (!argv[i].startsWith('--')) continue;
    const eq = argv[i].indexOf('=');
    if (eq > 2) { out[argv[i].slice(2, eq)] = argv[i].slice(eq + 1); continue; }
    const next = argv[i + 1];
    out[argv[i].slice(2)] = next !== undefined && !next.startsWith('--') ? (i++, next) : true;
  }
  return out;
}
