// REQ-C65-RUNLAUNCH: a launch answers inside the Databricks Apps proxy limit (about 60 s). The launch work runs on, and the request waits
// only LAUNCH_ANSWER_MS for it. A launch that is not done by then answers 202 with a launch id, and the page asks the board for the
// rest. The board is also the guard against a second run: a second request for the same launch (same person and same key) joins the
// first and never starts another.
const crypto = require('node:crypto');
const RP = require('./routePolicy');

// C67-START-SYNC-ROUTES: under the 3000 ms route bar (measured 8013 ms at 8000): a start route answers 202 well inside it and the page follows the board.
const LAUNCH_ANSWER_MS = 2500;
// Every other start route (a build submit, the run launch with its 3 s business-profile link wait) is slower than the bar by design and keeps the 8 s answer.
const LAUNCH_LONG_ANSWER_MS = 8000;
const LAUNCH_KEEP_MS = 30 * 60 * 1000;
const STARTING_TEXT = 'go/inspire is still starting your run: the workspace is slow to answer. This page keeps checking, and nothing needs to be pressed again.';

function answerMs(env = process.env, fallback = LAUNCH_ANSWER_MS) {
  const asked = Number(env.INSPIRE_LAUNCH_ANSWER_MS);
  return Number.isFinite(asked) && asked > 0 ? asked : fallback;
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
  // joinDone false: only a launch still running is joined (a route keyed by what was sent, not by a session id, may be pressed again once it ended).
  function start(key, owner, work, { joinDone = true, tag, joinOnlyTold = false } = {}) {
    sweep();
    let known = byKey.get(key) && byId.get(byKey.get(key));
    // joinOnlyTold: a route with its own one-at-a-time guard (409) joins a launch only once the page was told it is starting; two presses together reach the guard.
    if (known && joinOnlyTold && !known.done && !known.told) known = null;
    // A launch that ended in a refusal or failure started nothing, so the same launch may be tried again.
    // tag: a finished launch is also joined by the same press again (same tag), while a new press of the same ask (another tag) starts a new one.
    if (known && !(known.done && (known.result.status >= 400 || !(joinDone || (tag !== undefined && known.tag === tag))))) return known;
    const entry = { id: crypto.randomUUID(), key, owner, tag, done: false, result: null, doneAt: 0, startedAt: now() };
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

  const clear = () => { byId.clear(); byKey.clear(); };

  return { start, within, get, clear };
}

// C67-START-SYNC-ROUTES: the one wrapper for every start route that waits on the workspace. handler is the route's own (req, res) handler, run on the board with a
// recording res; the request waits answerMs() for it and otherwise answers 202 { state:'starting', launch_id }, which GET /api/run/launch/:launchId resolves.
// keyOf(req) names the launch (same person and same key join the running one). A handler that throws is a 500 on the board, as Express would answer.
function answeredRoute(board, { ownerOf, keyOf, joinDone = false, joinOnlyTold = false, answerFor = LAUNCH_ANSWER_MS }, handler) {
  return async (req, res) => {
    const owner = ownerOf(req);
    const entry = board.start(`${owner}|${keyOf(req)}`, owner, async () => {
      let status = 200;
      let body = null;
      const out = { req, status(code) { status = code; return out; }, json(data) { body = data; return out; }, send(data) { body = data; return out; }, set() { return out; }, setHeader() { return out; } };
      await handler(req, out);
      return { status, body };
    }, { joinDone, joinOnlyTold });
    const result = await board.within(entry, answerMs(process.env, answerFor));
    if (!result) entry.told = true;
    if (!result) return res.status(202).json(startingBody(entry));
    return res.status(result.status).json(result.body);
  };
}

// The key of a start route with no session id of its own: the route and what was sent, so a second press of the same request joins the first.
const bodyKey = (name) => (req) => `${name}:${crypto.createHash('sha256').update(JSON.stringify([req.body || {}, req.query || {}])).digest('hex')}`;

// The one board of this App, and the wrapper every start route uses (name: the route; keyOf: what makes two presses the same launch).
const board = createLaunchBoard();
const launcherKey = (req) => String(RP.forwardedPerson(req.headers) || '').trim().toLowerCase();
// answerFor: the route's own bound; a route that is not held to the 3000 ms bar keeps the long one (INSPIRE_LAUNCH_ANSWER_MS still overrides both).
const answered = (name, handler, keyOf = bodyKey(name), opts = {}) => answeredRoute(board, { ownerOf: launcherKey, keyOf, answerFor: LAUNCH_LONG_ANSWER_MS, ...opts }, handler);

// GET /api/run/launch/:launchId, the one follow route: the same status and body the start request would have had, or 202 while it still starts.
// Only the launcher reads it; a restart of the App empties the board.
const GONE_TEXT = 'go/inspire does not know this launch any more (the App restarted, or it is not yours). Check the Monitor page before you start it again: it may have started.';
async function follow(req, res) {
  const entry = board.get(req.params.launchId, launcherKey(req));
  if (!entry) return res.status(404).json({ error: GONE_TEXT });
  const result = await board.within(entry, Math.min(answerMs(process.env, LAUNCH_LONG_ANSWER_MS), 20000));
  if (!result) return res.status(202).json(startingBody(entry));
  return res.status(result.status).json(result.body);
}

const startingBody = (entry) => ({ state: 'starting', launch_id: entry.id, message: STARTING_TEXT });

module.exports = { follow, answered, answeredRoute, board, launcherKey, bodyKey, LAUNCH_ANSWER_MS, LAUNCH_LONG_ANSWER_MS, LAUNCH_KEEP_MS, STARTING_TEXT, answerMs, createLaunchBoard, startingBody };
