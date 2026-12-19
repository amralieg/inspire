# h654 REQ-654 (no cap on value: impossible numbers never show)
Step 1: origin/dev c873f7c8a already satisfies the row. Cap: app/backend/lib/valuePlausibility.js:5 MAX_YEARLY_USD=1e10; valueCasePlan.js:350-358; valueAnswers.js:51-54 and valueTotals.js:92 (too_large not shown or counted); ValueBox.jsx:33-34. No code change made.
Tests on origin/dev c873f7c8a (node --test, 3 files): c26Sw3ValueBound, c34V999TooLarge, valuePlausibility: 17 pass, 0 fail.
Earlier walk (wb27r2, run 761042965096148 on my-aws, build d3e8b1a94): all 21 dollar figures on the demo Review page under $1B (max $26.2M); limit: the UI cannot produce an impossible input, so the cap itself is proven by the backend tests.
REQ-654 NOT-WALKABLE c873f7c8a the UI cannot produce an impossible input (ledger row says not walkable); passing backend tests on dev are the proof.
No App, job, alert, dashboard or Genie space created by h654, so no D-33 cleanup. Not touched: the wb27 App and seeded data (owned by wb27 successors, still owed their cleanup).
DONE c873f7c8a
