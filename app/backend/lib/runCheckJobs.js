// REQ-793 (C65-CLS5K): the wizard's run check answers within a fixed bound whatever the scope size or the warehouse load. On a 5,000-table
// scope the check's reads outlast the App proxy's 120 s while the page also lists and classifies, so the request no longer waits for them:
// it answers `pending` once ANSWER_MS passes, the check goes on in the background, and the wizard asks again. An ask with the same key joins
// the check in flight (no new workspace call). A settled answer that lets the run go on is reused for REUSE_MS (entering the next step asks
// again with the same scope); any other answer is removed by the ask that collects it, so a refusal is checked afresh after a grant.
const ANSWER_MS = 10000; // C65-CLS5K: under the wizard's 15 s answer budget (20 s was over it on every pending ask)
const WORK_MS = 300000; // the check itself may run this long in the background before it ends with its stalled reason
const KEEP_MS = 120000; // a settled answer nobody collected is dropped after this long
const REUSE_MS = 60000; // REQ-803: the run check may reuse a 60 s old answer (a launch reads fresh)
const MAX_JOBS = 200;

function answerMsOf(env = process.env) {
  const asked = Number(env.INSPIRE_RUN_CHECK_ANSWER_MS);
  return Number.isFinite(asked) && asked > 0 ? asked : ANSWER_MS;
}

// reusable(value): whether a settled value may answer later asks for REUSE_MS
function createCheckJobs({ answerMs = answerMsOf(), keepMs = KEEP_MS, reuseMs = REUSE_MS, reusable = () => false, now = Date.now } = {}) {
  const jobs = new Map();
  const sweep = () => {
    const t = now();
    for (const [key, job] of jobs) if (job.doneAt && t - job.doneAt > (job.reuse ? reuseMs : keepMs)) jobs.delete(key);
    while (jobs.size > MAX_JOBS) jobs.delete(jobs.keys().next().value); // oldest first
  };
  // { value } or { error } when the check under `key` settles within the bound, else null (the check goes on). `start` runs once per check.
  async function answer(key, start, ms = answerMs) {
    sweep();
    let job = jobs.get(key);
    if (!job) {
      job = { doneAt: 0 };
      job.settled = Promise.resolve().then(start).then((value) => ({ value }), (error) => ({ error }));
      job.settled.then((got) => { job.doneAt = now(); job.reuse = Boolean(got.value !== undefined && reusable(got.value)); });
      jobs.set(key, job);
    }
    let timer;
    const late = new Promise((resolve) => { timer = setTimeout(() => resolve(null), ms); });
    const got = await Promise.race([job.settled, late]).finally(() => clearTimeout(timer));
    if (got && !job.reuse && jobs.get(key) === job) jobs.delete(key);
    return got;
  }
  return { answer, size: () => jobs.size, clear: () => jobs.clear() };
}

module.exports = { createCheckJobs, answerMsOf, ANSWER_MS, WORK_MS, KEEP_MS, REUSE_MS };
