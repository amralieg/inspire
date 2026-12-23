import { formatClockUtc, formatWhen, utcDate } from './formatWhen.js';
import { ENDED_CATEGORY, stageProgressOf, stepCategory } from '../../../shared/stageProgress.mjs';
import { COPY_SEND_LABEL, failureCauseOf, sendText, splitTechnical } from './plainText.js';

export const SESSION_QUIET_AFTER_MS = 30 * 60 * 1000;

export function sessionFinished(session) {
  return Boolean(session) && (Boolean(session.completed_on) || Number(session.completed_percent) >= 100);
}

export const SESSION_FAILED = 'failed';

export function sessionFailed(session) {
  return sessionFinished(session) && String(session.processing_status || '').toLowerCase() === SESSION_FAILED;
}

export function sessionSucceeded(session) {
  return sessionFinished(session) && !sessionFailed(session);
}

export function sessionQuietSince(session, now, quietAfter = SESSION_QUIET_AFTER_MS) {
  if (!session || sessionFinished(session) || !Number.isFinite(now)) return null;
  const last = utcDate(session.last_updated) || utcDate(session.create_at);
  return last && now - last.getTime() > quietAfter ? last.toISOString() : null;
}

export function sessionStatus(session, now) {
  if (!session) return 'none';
  const held = String(session.processing_status || '').toLowerCase().replace('canceled', 'cancelled');
  if (held === 'deferred' || held === 'cancelled') return held;
  if (sessionFailed(session)) return 'failed';
  if (sessionFinished(session)) return 'finished';
  return sessionQuietSince(session, now) ? 'quiet' : 'running';
}

export function sessionCountsLine(sessions, now) {
  const list = Array.isArray(sessions) ? sessions : [];
  const done = list.filter(sessionSucceeded).length;
  const running = list.filter((s) => sessionStatus(s, now) === 'running').length;
  const quiet = list.filter((s) => sessionStatus(s, now) === 'quiet').length;
  const failed = list.filter(sessionFailed).length;
  return [`${done} completed`, running && `${running} in progress`, quiet && `${quiet} with no news`, failed && `${failed} failed`].filter(Boolean).join(' · ');
}

export function quietLine(since, now) {
  return `No news from this run since ${formatClockUtc(since, now)}.`;
}

export function viewerLine(runInfo) {
  const note = String(runInfo?.viewer_note || '').trim();
  return note && !/[.!?]$/.test(note) ? `${note}.` : note;
}

export function runElapsedMs(runInfo, now) {
  const total = Number(runInfo?.run_duration);
  if (total > 0) return total;
  const start = Number(runInfo?.start_time);
  const end = Number(runInfo?.end_time);
  if (start > 0 && end >= start) return end - start;
  const execution = Number(runInfo?.execution_duration);
  if (execution > 0) return execution;
  if (start > 0 && !(end > 0) && Number.isFinite(now) && now >= start) return now - start;
  return null;
}

export function runTitle(runInfo, businessName) {
  const business = String(businessName || '').trim() || 'Inspire run';
  const started = Number(runInfo?.start_time) > 0 ? formatWhen(Number(runInfo.start_time)) : '';
  return started ? `${business}, started ${started}` : business;
}

export { stageProgressOf, stepCategory };

const stepEnded = (step) => Object.hasOwn(ENDED_CATEGORY, String(step?.status || ''));

function eventAt(step) {
  const payload = step?.result_json;
  const at = utcDate(payload && typeof payload === 'object' ? payload.event_at : null) || utcDate(step?.last_updated);
  return at ? at.getTime() : null;
}

function replaces(held, next) {
  const before = eventAt(held);
  const after = eventAt(next);
  if (before !== null && after !== null && before !== after) return after > before;
  return stepEnded(next) || !stepEnded(held);
}

// Row identity across concurrent plans of one session: event_id column, else step_id + plan_id, else step_id.
function rowKey(step) {
  if (step?.event_id) return `e:${step.event_id}`;
  const plan = step?.result_json && typeof step.result_json === 'object' ? step.result_json.plan_id : null;
  return plan ? `p:${plan}:${step.step_id}` : `s:${step.step_id}`;
}

export function mergeSteps(previous, incoming) {
  const byId = new Map((previous || []).map((step) => [rowKey(step), step]));
  for (const step of incoming || []) {
    const id = rowKey(step);
    const held = byId.get(id);
    if (!held || replaces(held, step)) byId.set(id, step);
  }
  // A start row and its end or skip row carry different event_ids; the end settles the open start of the same step and plan; no start follows an end of one step_id: each start takes a fresh id (inspire_lib.py:37062) and an ended round is terminal (inspire_lib.py:66064, 66150).
  const planStep = (step) => `${step?.result_json?.plan_id ?? ''}:${step.step_id}`;
  const settled = new Set([...byId.values()].filter(stepEnded).map(planStep));
  return [...byId.values()].filter((step) => stepEnded(step) || !settled.has(planStep(step))).sort((a, b) => String(a.last_updated || '').localeCompare(String(b.last_updated || '')));
}

const RUN_TERMINAL = new Set(['TERMINATED', 'INTERNAL_ERROR', 'SKIPPED']);

export function runEnded(runInfo) {
  return RUN_TERMINAL.has(String(runInfo?.life_cycle_state || ''));
}

export function runStopped(runInfo) {
  return runEnded(runInfo) && ['CANCELED', 'CANCELLED', 'UPSTREAM_CANCELED'].includes(String(runInfo?.result_state || ''));
}

export function runEndedBadly(runInfo) {
  return runEnded(runInfo) && !runStopped(runInfo) && String(runInfo?.result_state || '') !== 'SUCCESS';
}

export const RUN_FAILED_TEXT = 'The run failed, so open the run log to see which step stopped it.';
const RESULT_TEXT = {
  TIMEDOUT: 'The run went past its time limit and Databricks stopped it, so open the run log to see which step was still going.',
  MAXIMUM_CONCURRENT_RUNS_REACHED: 'Databricks did not start the run because another run of the same job was still going, so wait for that run to end and start this one again.',
  SKIPPED: 'Databricks skipped the run and it read nothing, so start a new run on the Start page.',
};

const PROGRAM_FAULT = /\b[A-Z]\w*(?:Error|Exception)\b|Traceback|File "/;

export function runFailureText(runInfo) {
  const failedTask = (runInfo?.tasks || []).find((t) => t.result_state && t.result_state !== 'SUCCESS') || null;
  const platform = String(runInfo?.state_message || '').trim();
  const raw = [String(failedTask?.error || failedTask?.state_message || '').trim()].filter((s) => s && s !== platform);
  const known = RESULT_TEXT[String(runInfo?.result_state || '')] || (runInfo?.life_cycle_state === 'SKIPPED' ? RESULT_TEXT.SKIPPED : '');
  if (known) return { text: known, details: raw };
  const caused = [...raw, platform].find((s) => s && failureCauseOf(s));
  if (caused) return { text: `The run failed: ${caused}`, details: raw.filter((s) => s !== caused) };
  const said = raw.find((s) => !PROGRAM_FAULT.test(s));
  if (said) return { text: said, details: raw.filter((s) => s !== said) };
  if (raw.length) return { text: RUN_FAILED_TEXT, details: raw };
  return { text: platform && !PROGRAM_FAULT.test(platform) ? platform : RUN_FAILED_TEXT, details: [] };
}

export const POLL_GIVE_UP_AFTER = 15;
// A run the App has just launched may not have its launch record yet: the read answers 403 'recorded' until the record shows. Monitor
// keeps the run in Starting for this long before it says Inspire has no record of it.
export const RUN_RECORD_WAIT_MS = 120000;

// The policy refusal 'recorded' (the run is not in Inspire's own launch record), as the route answers it.
export function isUnrecordedRefusal(error) {
  return error?.status === 403 && error?.body?.policy?.rule === 'recorded';
}

export function unrecordedWaitOver(firstRefusedAt, now, waitMs = RUN_RECORD_WAIT_MS) {
  return firstRefusedAt != null && now - firstRefusedAt >= waitMs;
}
export const RUN_GONE_TEXT = 'This run no longer exists in Databricks, so start a new run on the Start page.';

export function pollFailure(error, failures) {
  const message = String(error?.message || error || '').trim();
  const cause = failureCauseOf(message);
  const transient = error?.status === undefined || Boolean(cause?.transient) || [429, 502, 503, 504].includes(error?.status);
  if (transient && failures < POLL_GIVE_UP_AFTER) {
    return { stop: false, transient, text: 'Inspire cannot reach this run right now and checks again every few seconds.', details: message ? [message] : [] };
  }
  if (error?.status === 404) return { stop: true, transient, text: RUN_GONE_TEXT, details: message ? [message] : [] };
  const text = transient ? `Inspire stopped checking this run after ${failures} tries: ${message}` : `Inspire cannot check this run: ${message}`;
  return { stop: true, transient, text, details: [] };
}

export const CHECK_AGAIN_LABEL = 'Check again';

export function monitorFailureChoices({ cannotRead = false, unrecorded = false } = {}) {
  return [
    cannotRead && { id: 'read', label: CHECK_AGAIN_LABEL, detail: unrecorded ? 'Inspire checks its record of this run again.' : 'Once you have access, Inspire reads this run again.' },
    { id: 'copy', label: COPY_SEND_LABEL, detail: cannotRead ? 'Copies the run and what Inspire could not read, to send to the person who started it.' : 'Copies the run and its error, to send to whoever looks after Inspire.' },
  ].filter(Boolean);
}

export function monitorSendText({ label = '', detail = '', details: more = [], runId = '', sessionId = '', runUrl = '' } = {}) {
  const { plain, details } = splitTechnical(detail);
  const about = [runId && `Run ${runId}`, sessionId && `session ${sessionId}`].filter(Boolean).join(', ');
  return sendText([label && `${label}${about ? ` (${about})` : ''}`, plain].filter(Boolean).join(': '), [...details, ...more, runUrl].filter(Boolean));
}

export const STAGE_IDLE_GAP_MS = 120000;

export function stageDurationsOf(steps) {
  const stages = new Map();
  for (const s of Array.isArray(steps) ? steps : []) {
    const at = Date.parse(s.last_updated);
    if (Number.isNaN(at)) continue;
    const name = s.stage_name || 'Pipeline';
    const stage = stages.get(name) || [];
    stage.push(at);
    stages.set(name, stage);
  }
  return [...stages.entries()].map(([name, times]) => {
    times.sort((a, b) => a - b);
    let ms = 0;
    for (let i = 1; i < times.length; i += 1) {
      const gap = times[i] - times[i - 1];
      if (gap <= STAGE_IDLE_GAP_MS) ms += gap;
    }
    return { name, first: times[0], ms };
  }).sort((a, b) => a.first - b.first).map(({ name, ms }) => ({ name, ms }));
}
