# yreq629 result (REQ-629), base origin/dev 327664c63, no source change needed
Step 1: origin/dev already satisfies REQ-629. Fix commits on dev: a8dd316e3 (fail-first test), 7156950ad, a7e439de3 (once per terminal run), 7ef44fd8b (merge), 97c11c01c (refresh on value save), e25bc9319 (guards). Code: app/backend/lib/runValueTags.js, wired in inspireJobParams.js:459 and server.js:3326. Two tags on every run job (discovery cost saved, provisional value at stake, thousands), refreshed after each terminal run and each value save.
Proof: node --test runValueTags.test.js req629PollRefresh.test.js inspireJobParams.test.js on 327664c63: 31 tests, 31 pass, 0 fail.
Earlier briefs q629 and ft56 reached the same finding (q629 DONE 00b8a64, ft56 DONE 7fda012).
Step 3: tags are Databricks Jobs API metadata, not an App screen, so there is no row to walk at 1440x900 or 1280x800. No App, job, alert, dashboard or Genie space created (D-33: nothing to delete). No serverless run submitted (CI hold). Lines added/removed: src 0/0, tests 0/0. The ledger row still reads OPEN; the coordinator can mark it done.
REQ-629 NOT-WALKABLE scratch/c98_yreq629 327664c63 tags are job metadata not UI; fix already on dev; 31 passing tests are the proof
DONE 17ff7dac7e73fda677ce39a9986f13cf3be41c03
