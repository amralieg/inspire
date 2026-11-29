// The stage math of the Monitor, shared with the App backend (REQ-587 d13); the Monitor's monitorState.js imports it.
export const ENDED_CATEGORY = {
  ended_success: 'success', completed: 'success', ended_warning: 'warning', ended_error: 'error', failed: 'error', error: 'error',
  skipped: 'skipped',
};

export function stepCategory(status, live) {
  return ENDED_CATEGORY[String(status || '')] || (live ? 'running' : 'open');
}

/** One stage: a skipped step is settled like success and warning; an all-skipped stage reads 'skipped'. */
export function stageProgressOf(steps, live) {
  const list = Array.isArray(steps) ? steps : [];
  const cats = list.map((s) => stepCategory(s?.status, live));
  const total = list.length;
  const settled = cats.filter((c) => c === 'success' || c === 'warning' || c === 'skipped').length;
  let state = 'waiting';
  if (cats.includes('error')) state = 'error';
  else if (cats.includes('running')) state = 'running';
  else if (total > 0 && cats.every((c) => c === 'skipped')) state = 'skipped';
  else if (total > 0 && settled === total) state = 'done';
  return { state, settled, total, percent: total ? Math.round((settled / total) * 100) : 0 };
}

// event_at decides; last_updated alone is unreliable, so it only breaks the tie or stands in when event_at is missing.
function newerRow(a, b) {
  const ea = String(a.event_at || ''); const eb = String(b.event_at || '');
  if (ea && eb && ea !== eb) return ea > eb;
  return String(a.last_updated || '') >= String(b.last_updated || '');
}

/** A run's progress from its step rows: the latest row per step_id, grouped by stage; done counts stages that are done or skipped. No rows is 0 of 0. */
export function runProgressOf(stepRows, live) {
  const latest = new Map();
  for (const r of stepRows || []) {
    const held = latest.get(String(r.step_id));
    if (!held || newerRow(r, held)) latest.set(String(r.step_id), r);
  }
  const stages = new Map();
  for (const r of latest.values()) {
    const key = String(r.stage_name || '');
    if (!stages.has(key)) stages.set(key, []);
    stages.get(key).push(r);
  }
  const states = [...stages.values()].map((steps) => stageProgressOf(steps, live).state);
  const done = states.filter((s) => s === 'done' || s === 'skipped').length;
  const total = states.length;
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 };
}
