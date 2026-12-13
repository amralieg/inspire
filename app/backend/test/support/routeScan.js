'use strict';
// REQ-593a: the route scan the identity tests share. It reads JavaScript source without a parser: strings, template literals (with nested
// ${...}), comments and regex literals are skipped, so a quote or brace inside them never moves a bracket match. A route's text is its
// registration call plus every function it names in the same file (one level), and only real function definitions count: a local
// `const token = (...)` elsewhere in the file is not a helper.

// The index after the literal or comment that starts at i, or i when none starts there.
function skip(t, i, prev) {
  const c = t[i];
  if (c === '/' && t[i + 1] === '/') { const e = t.indexOf('\n', i); return e < 0 ? t.length : e; }
  if (c === '/' && t[i + 1] === '*') { const e = t.indexOf('*/', i + 2); return e < 0 ? t.length : e + 2; }
  if (c === "'" || c === '"') { let k = i + 1; while (k < t.length && t[k] !== c && t[k] !== '\n') k += t[k] === '\\' ? 2 : 1; return k + 1; }
  if (c === '`') {
    let k = i + 1;
    while (k < t.length && t[k] !== '`') {
      if (t[k] === '\\') k += 2;
      else if (t[k] === '$' && t[k + 1] === '{') k = closeOf(t, k + 1) + 1;
      else k += 1;
    }
    return k + 1;
  }
  // A regex literal starts where an operand is expected: after an operator, an opening bracket, or the start of a statement.
  if (c === '/' && /^$|[=(,:[!&|?{};+\-*%<>~^]$|\b(return|typeof|case|of|in)$/.test(prev)) {
    let k = i + 1;
    let cls = false;
    while (k < t.length && t[k] !== '\n' && (cls || t[k] !== '/')) {
      if (t[k] === '\\') k += 1;
      else if (t[k] === '[') cls = true;
      else if (t[k] === ']') cls = false;
      k += 1;
    }
    return k + 1;
  }
  return i;
}

// The index of the bracket that closes the one at i.
function closeOf(t, i) {
  const open = t[i];
  const close = { '(': ')', '{': '}', '[': ']' }[open];
  let depth = 0;
  let prev = '';
  for (let k = i; k < t.length;) {
    const next = skip(t, k, prev);
    if (next !== k) { k = next; prev = 'x'; continue; }
    const c = t[k];
    if (c === open) depth += 1;
    else if (c === close) { depth -= 1; if (depth === 0) return k; }
    if (!/\s/.test(c)) prev = /\w/.test(c) ? (/\w$/.test(prev) ? prev + c : c).slice(-8) : c;
    k += 1;
  }
  return t.length;
}

// t with the text of every string, comment and regex literal blanked; a template keeps its ${...} code. Words in a message are not names.
function codeOf(t) {
  let out = '';
  let prev = '';
  for (let k = 0; k < t.length;) {
    if (t[k] === '`') {
      out += ' ';
      k += 1;
      while (k < t.length && t[k] !== '`') {
        if (t[k] === '$' && t[k + 1] === '{') { const e = closeOf(t, k + 1); out += ` ${codeOf(t.slice(k + 1, e + 1))}`; k = e + 1; } else { out += t[k] === '\n' ? '\n' : ' '; k += 1; }
      }
      out += ' ';
      k += 1;
      prev = 'x';
      continue;
    }
    const next = skip(t, k, prev);
    if (next !== k) { out += t.slice(k, next).replace(/[^\n]/g, ' '); k = next; prev = 'x'; continue; }
    const c = t[k];
    out += c;
    if (!/\s/.test(c)) prev = /\w/.test(c) ? (/\w$/.test(prev) ? prev + c : c).slice(-8) : c;
    k += 1;
  }
  return out;
}

// The text of the function named id in t (a declaration, or a const/let bound to a function or arrow), or null.
function definitionOf(t, id) {
  const re = new RegExp(`(?:^|\\n)[ \\t]*(?:async\\s+)?function\\s*\\*?\\s*${id}\\s*\\(|(?:^|\\n)[ \\t]*(?:const|let)\\s+${id}\\s*=\\s*(async\\s*)?(function\\b[^(]*\\(|\\(|[A-Za-z_]\\w*\\s*=>)`);
  const d = re.exec(t);
  if (!d) return null;
  let k = d.index + d[0].length - 1;
  if (t[k] === '(') k = closeOf(t, k) + 1;
  const arrow = /^\s*=>\s*/.exec(t.slice(k));
  if (!/\bfunction\b/.test(d[0]) && !arrow) return null;
  if (arrow) {
    k += arrow[0].length;
    if (t[k] !== '{' && t[k] !== '(') { const e = t.indexOf('\n', k); return t.slice(d.index, e < 0 ? t.length : e); }
  } else k = t.indexOf('{', k);
  return t.slice(d.index, closeOf(t, k) + 1);
}

const ROUTE = /\bapp\.(get|post|put|patch|delete|all)\(\s*(['"`])((?:(?!\2)[^\n])*)\2/g;

// Names the text declares itself (const/let/var, destructuring included): a handler's own `const run = ...` is not a function elsewhere.
function localNames(text) {
  const out = new Set();
  for (const m of text.matchAll(/\b(?:const|let|var)\s+([A-Za-z_]\w*|\{[^}=]*\}|\[[^\]=]*\])/g)) {
    for (const n of m[1].match(/[A-Za-z_]\w*(?=\s*(?:[,}\]]|$))/g) || []) out.add(n);
  }
  return out;
}

// route key -> [the text of its registration, then each function it names (one level, same file)]
function routeParts(text, skipNames = new Set()) {
  const out = {};
  for (const m of text.matchAll(ROUTE)) {
    const start = m.index + 4 + m[1].length;
    const call = text.slice(start, closeOf(text, start) + 1);
    const code = codeOf(call.slice(m[0].length - 4 - m[1].length));
    const own = localNames(code);
    const parts = [call];
    for (const id of new Set(code.match(/(?<![.\w$])[A-Za-z_]\w*\b/g) || [])) {
      if (skipNames.has(id) || own.has(id)) continue;
      const d = definitionOf(text, id);
      if (d) parts.push(d);
    }
    out[`${m[1].toUpperCase()} ${m[3]}`] = parts;
  }
  return out;
}

const routeTexts = (text, skipNames) => Object.fromEntries(Object.entries(routeParts(text, skipNames)).map(([k, parts]) => [k, parts.join('\n')]));

// The lines of one function's code where a token from `helper` (a regex of the App-token helpers) is used. A line that only binds the token
// to a name (`const token = await appOwnToken();`, `|| req.dbToken`, `.catch(() => '')`) is not a use; every later line naming it is.
function tokenSites(part, helper) {
  // Statements: split at each line end and each `;` (codeOf keeps every position, so the source splits at the same places).
  const code = codeOf(part);
  const cuts = [0, ...[...code.matchAll(/\n|;(?=[ \t])/g)].map((m) => m.index + 1), code.length + 1];
  const raw = cuts.slice(1).map((e, i) => part.slice(cuts[i], e - 1));
  const lines = cuts.slice(1).map((e, i) => code.slice(cuts[i], e - 1));
  const named = new Set();
  const call = `\\(?\\s*await\\s+(?:${helper.source.replace(/^\\b\(|\)\\b$/g, '')})\\s*\\([^()]*\\)\\s*\\)?(?:\\.catch\\(\\(\\)\\s*=>\\s*[^()]*\\))?`;
  const bindOne = new RegExp(`\\b(?:const|let|var)\\s+([A-Za-z_]\\w*)\\s*=\\s*${call}\\s*(?:\\|\\|\\s*[\\w.\\s]+)?;?\\s*$`);
  const bindPair = /\b(?:const|let|var)\s+\[([^\]]*)\]\s*=\s*\[([^\]]*)\]/;
  const sites = [];
  lines.forEach((line, i) => {
    const one = bindOne.exec(line) || (named.size && new RegExp(`\\b(?:const|let|var)\\s+([A-Za-z_]\\w*)\\s*=\\s*(?:${[...named].join('|')})\\s*;?\\s*$`).exec(line));
    if (one) { named.add(one[1]); return; } // `const token = personToken;` after personToken was bound to the App token names it too
    const pair = bindPair.exec(line);
    if (pair) {
      const values = pair[2].split(',');
      const mine = pair[1].split(',').map((n) => n.trim()).filter((n, k) => helper.test(values[k] || ''));
      if (mine.length) { mine.forEach((n) => named.add(n)); return; }
    }
    const names = [...named].join('|');
    const token = names ? `(?:${helper.source}|${names})` : helper.source;
    // A use hands the token on: an argument, `{ token }`, `appToken: await ...`, or `return token`; a test such as `!token` reads nothing.
    const passed = new RegExp(`[(,]\\s*(?:\\(\\s*)?(?:await\\s+)?${token}(?![\\w$])(?!\\s*(?:\\?|&&|\\|\\||===|!==))|[{,]\\s*${token}\\s*[,}]|\\w:\\s*(?:await\\s+)?${token}\\s*\\(|\\breturn\\s+(?:\\(\\s*)?(?:await\\s+)?${token}(?![\\w$])(?!\\s*(?:\\?|&&|\\|\\||===|!==))`);
    if (!passed.test(line)) return;
    // The site is the statement (to where its brackets close, at most 8 lines) with the 2 lines before it, in the source text.
    let end = i;
    let depth = 0;
    for (; end < Math.min(lines.length, i + 8); end += 1) {
      depth += (lines[end].match(/[([{]/g) || []).length - (lines[end].match(/[)\]}]/g) || []).length;
      if (depth <= 0) break;
    }
    sites.push(raw.slice(Math.max(0, i - 2), end + 1).join('\n'));
  });
  return sites;
}

module.exports = { closeOf, codeOf, definitionOf, localNames, routeParts, routeTexts, tokenSites };
