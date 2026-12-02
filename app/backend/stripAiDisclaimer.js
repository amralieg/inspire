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
const UNKNOWN_SENTENCE = /[^.!?\n]*\bUNKNOWN[_ ]FROM[_ ]METADATA\b[^.!?\n]*[.!?]?\s*/g;
const ASSUMPTION_TAG = /\[\s*ASSUMPTION\b[^[\]]*\]\s*/gi;
const USE_CASE_KEYS = new Set(['domains', 'use_cases']);

/** Walk JSON-like trees and strip disclaimer HTML and agent markers from string fields that look affected. */
function stripDisclaimerDeep(val, inUseCase = false) {
  if (typeof val === 'string') {
    val = val.replace(UNKNOWN_SENTENCE, '').replace(inUseCase ? /$^/ : ASSUMPTION_TAG, '').trim();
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
