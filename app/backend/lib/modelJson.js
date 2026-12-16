// BUG-C91-PROPOSE-502: a model that corrects itself answers several JSON objects with prose between them; the first "{" to the last "}" is then no JSON.
// The shared reader of the scope and plan routes: every balanced top-level object is tried, the LAST one that parses and carries the array `key` wins.
const { parseExactJson } = require('./exactJson');

function lastJsonObject(body, key) {
  const text = String(body || '');
  let found = null;
  for (let start = text.indexOf('{'); start >= 0; start = text.indexOf('{', start + 1)) {
    let depth = 0;
    let inString = false;
    let end = -1;
    for (let i = start; i < text.length && end < 0; i++) {
      const ch = text[i];
      if (inString) { if (ch === '\\') i += 1; else if (ch === '"') inString = false; } else if (ch === '"') inString = true; else if (ch === '{') depth += 1; else if (ch === '}' && --depth === 0) end = i;
    }
    if (end < 0) continue;
    let parsed = null;
    try { parsed = parseExactJson(text.slice(start, end + 1)); } catch { parsed = null; }
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed[key])) { found = parsed; start = end; }
  }
  return found;
}

module.exports = { lastJsonObject };
