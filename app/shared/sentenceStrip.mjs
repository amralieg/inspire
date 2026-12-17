// REQ-806: the one linear sentence strip for the agent-marker and schema sentences (backend disclaimer strip, document text).
// `sentence` is a sticky (/y) regex that opens with [^.!?\n]*; `head` (optional, sticky) is a tag that opens with "[".
// The result equals text.replace() with the global twin of /head|sentence/: a sentence match can only start at the text start, right
// after [.!?\n] or where the previous match ended (one character earlier would also match), and a tag only at "[". Trying only those
// starts reads each sentence a bounded number of times, so long text, long tails and whitespace runs stay linear.
const NEXT_START = /[.!?\n[]/g;

export function stripSentences(text, sentence, head = null) {
  const s = String(text ?? '');
  let out = ''; let kept = 0; let pos = 0; let sentenceStart = true;
  for (;;) {
    let len = 0;
    if (head && s[pos] === '[') { head.lastIndex = pos; const m = head.exec(s); len = m ? m[0].length : 0; }
    if (!len && sentenceStart) { sentence.lastIndex = pos; const m = sentence.exec(s); len = m ? m[0].length : 0; }
    if (len) { out += s.slice(kept, pos); pos += len; kept = pos; sentenceStart = true; continue; }
    NEXT_START.lastIndex = s[pos] === '[' ? pos + 1 : pos;
    const m = NEXT_START.exec(s);
    if (!m) break;
    if (m[0] === '[') { pos = m.index; sentenceStart = false; } else { pos = m.index + 1; sentenceStart = true; }
  }
  return kept ? out + s.slice(kept) : s;
}
