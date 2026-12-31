// REQ-766: the phrases of the typed use cases (lines, then commas and semicolons), and the ones no use case covers (planRuns decides).
import { planRuns } from './runPlanner';
import { stripListMark } from './matchReport';

const segments = (line) => line.split(/[,;]/).map((s) => s.trim()).filter(Boolean);

// A line's first segment is its use case; every segment is a phrase. The planner lists the phrases no use case holds.
export function notUsedPhrases(text) {
  const lines = String(text ?? '').split(/\r?\n/).map((l) => segments(stripListMark(l))).filter((s) => s.length);
  const phrases = lines.flat();
  return planRuns({ runType: 'Match', userUseCases: lines.map((s) => ({ text: s[0] })), phrases }).notUsed;
}
