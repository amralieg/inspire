/**
 * Removes the common Databricks-style yellow "AI-generated / demonstration / not liable"
 * disclaimer block from stored text (Genie instructions, etc.).
 */
function stripAiDemoDisclaimerHtml(s) {
  if (typeof s !== 'string' || !s) return s;
  let out = s;
  out = out.replace(
    /<div\b[^>]*\bstyle\s*=\s*(["'])(?:(?!\1).)*#\s*fff3cd(?:(?!\1).)*\1[^>]*>[\s\S]*?<\/div>/gi,
    (m) => {
      const L = m.toLowerCase();
      if (L.includes('disclaimer') && L.includes('ai-generated') && L.includes('liable')) return '';
      return m;
    },
  );
  return out.replace(/\n{3,}/g, '\n\n').trimEnd();
}

// RC11J-W3-01: the agent's own markers are not customer text: the sentence naming UNKNOWN_FROM_METADATA goes, and so does a "[ASSUMPTION ...]" tag
// outside the use cases (a use case's tag is worded by the page, placeholderWords.js).
const { stripSentences } = require('../shared/sentenceStrip.mjs');
const UNKNOWN_SENTENCE = /[^.!?\n]*\bUNKNOWN[_ ]FROM[_ ]METADATA\b[^.!?\n]*[.!?]?\s*/y;
const ASSUMPTION_TAG = /\[\s*ASSUMPTION\b[^[\]]*\]\s*/gi;
// REQ-806: an unanchored [^.!?\n]* prefix is quadratic on a long text with no sentence mark (46 s for 600 use cases of 18 KB), so the sentence
// is tried only where it can start (shared/sentenceStrip.mjs), with the same output as the global replace. The marker test stays as a fast path.
const UNKNOWN_MARKER = /\bUNKNOWN[_ ]FROM[_ ]METADATA\b/;
const USE_CASE_KEYS = new Set(['domains', 'use_cases']);

/** Walk JSON-like trees and strip disclaimer HTML and agent markers from string fields that look affected. */
function stripDisclaimerDeep(val, inUseCase = false) {
  if (typeof val === 'string') {
    if (UNKNOWN_MARKER.test(val)) val = stripSentences(val, UNKNOWN_SENTENCE);
    if (!inUseCase && val.includes('[')) val = val.replace(ASSUMPTION_TAG, '');
    val = val.trim();
    const L = val.toLowerCase();
    if (L.includes('fff3cd') || (L.includes('disclaimer') && L.includes('ai-generated'))) {
      return stripAiDemoDisclaimerHtml(val);
    }
    return val;
  }
  if (Array.isArray(val)) return val.map((v) => stripDisclaimerDeep(v, inUseCase));
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = stripDisclaimerDeep(v, inUseCase || USE_CASE_KEYS.has(k));
    }
    return out;
  }
  return val;
}

module.exports = { stripAiDemoDisclaimerHtml, stripDisclaimerDeep };
