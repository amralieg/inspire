import { stageLabel } from './runPhases.js';

// REQ-511 Monitor C (F186), REQ-555/REQ-1555: how long each stage worked. A stage's steps are saved one by one, so the gap between two
// saves is busy time only when it is short; a gap longer than IDLE_GAP_MS is the run waiting (a queue, a retry, another stage) and is not counted.
export const IDLE_GAP_MS = 2 * 60 * 1000;
export function stageDurationsOf(steps) {
  const stages = new Map();
  for (const s of Array.isArray(steps) ? steps : []) {
    const at = Date.parse(s.last_updated);
    if (Number.isNaN(at)) continue;
    const name = stageLabel(s.stage_name) || 'Pipeline'; // REQ-1556: one label per stage
    if (!stages.has(name)) stages.set(name, []);
    stages.get(name).push(at);
  }
  return [...stages.entries()].map(([name, times]) => {
    times.sort((a, b) => a - b);
    let ms = 0;
    for (let i = 1; i < times.length; i++) if (times[i] - times[i - 1] <= IDLE_GAP_MS) ms += times[i] - times[i - 1];
    return { name, first: times[0], ms };
  }).sort((a, b) => a.first - b.first).map(({ name, ms }) => ({ name, ms }));
}
