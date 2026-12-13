// REQ-C65-RUNLAUNCH: a launch answers inside the Databricks Apps proxy limit (about 60 s). The launch work runs on, and the request waits
// only LAUNCH_ANSWER_MS for it. A launch that is not done by then answers 202 with a launch id, and the page asks the board for the
// rest. The board is also the guard against a second run: a second request for the same launch (same person and same key) joins the
// first and never starts another.
const crypto = require('node:crypto');

const LAUNCH_ANSWER_MS = 8000;
const LAUNCH_KEEP_MS = 30 * 60 * 1000;
const STARTING_TEXT = 'go/inspire is still starting your run: the workspace is slow to answer. This page keeps checking, and nothing needs to be pressed again.';

function answerMs(env = process.env) {
  const asked = Number(env.INSPIRE_LAUNCH_ANSWER_MS);
  return Number.isFinite(asked) && asked > 0 ? asked : LAUNCH_ANSWER_MS;
}

function createLaunchBoard({ keepMs = LAUNCH_KEEP_MS, now = Date.now } = {}) {
  const byId = new Map();
  const byKey = new Map();

  function sweep() {
    for (const [id, entry] of byId) {
      if (entry.done && now() - entry.doneAt > keepMs) {
        byId.delete(id);
        if (byKey.get(entry.key) === id) byKey.delete(entry.key);
      }
    }
  }

  // work() resolves { status, body } (never rejects: a throw is stored as a 500). Returns the entry; a second call with a live key joins it.
  function start(key, owner, work) {
    sweep();
    const known = byKey.get(key) && byId.get(byKey.get(key));
    // A launch that ended in a refusal or failure started nothing, so the same launch may be tried again.
    if (known && !(known.done && known.result.status >= 400)) return known;
    const entry = { id: crypto.randomUUID(), key, owner, done: false, result: null, doneAt: 0, startedAt: now() };
    entry.settled = Promise.resolve().then(work).catch((err) => ({ status: 500, body: { error: String((err && err.message) || err) } })).then((result) => {
      entry.result = result;
      entry.done = true;
      entry.doneAt = now();
      return result;
    });
    byId.set(entry.id, entry);
    byKey.set(key, entry.id);
    return entry;
  }

  // Resolves with the entry's result when it settles within ms, else null.
  async function within(entry, ms) {
    let timer = null;
    const late = new Promise((resolve) => { timer = setTimeout(() => resolve(null), ms); });
    try {
      return await Promise.race([entry.settled, late]);
    } finally {
      clearTimeout(timer);
    }
  }

  const get = (id, owner) => {
    const entry = byId.get(String(id));
    return entry && entry.owner === owner ? entry : null;
  };

  return { start, within, get };
}

const startingBody = (entry) => ({ state: 'starting', launch_id: entry.id, message: STARTING_TEXT });

module.exports = { LAUNCH_ANSWER_MS, LAUNCH_KEEP_MS, STARTING_TEXT, answerMs, createLaunchBoard, startingBody };
