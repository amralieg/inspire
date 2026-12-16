// The one reader of JSON objects inside a model reply (BUG-C91-PROPOSE-502): a model that corrects itself answers several objects with prose between them,
// so the first "{" to the last "}" is no JSON. Every balanced top-level {...} is tried; braces inside JSON strings are ignored; prose in braces is skipped.
const { parseExactJson } = require('./exactJson');

// Every object that parses, in order of appearance.
function jsonObjectsIn(raw) {
  const text = String(raw || '');
  const found = [];
  for (let start = text.indexOf('{'); start !== -1; start = text.indexOf('{', start + 1)) {
    let depth = 0; let inString = false; let escaped = false;
    for (let i = start; i < text.length; i += 1) {
      const ch = text[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
      } else if (ch === '"') inString = true;
      else if (ch === '{') depth += 1;
      else if (ch === '}') {
        depth -= 1;
        if (depth === 0) {
          try {
            const value = parseExactJson(text.slice(start, i + 1));
            if (value && typeof value === 'object' && !Array.isArray(value)) found.push(value);
          } catch (_) { /* prose in braces, not JSON */ }
          break;
        }
      }
    }
  }
  return found;
}

// The LAST object that carries the array `key`, or null.
function lastJsonObject(raw, key) {
  return jsonObjectsIn(raw).filter((o) => Array.isArray(o[key])).pop() || null;
}

module.exports = { jsonObjectsIn, lastJsonObject };
