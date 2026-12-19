# cr302 REQ-302 record side panel title and goal
REQ-302 ALREADY-ON-DEV 5a1aa683a app/agent/agent/app_shell/web/test/rc2RecordPanel.test.mjs 7/7 pass on origin/dev 43b998d47; same file 6/7 pass (1 fail) with src at 7a60eef90 (before the fix), so the goal-line case is fail-first. Code: records.js (title "<action> for <record identifier>", goal "Your job is to answer: <use case question>, now look at this record: <record data>"), Records.jsx (Explain renders in the drawer).
REQ-302 NOT-WALKED: no existing built MVP App; the brief bars creating an App and my-gcp/my-uae/my-adp. work.test.mjs and entityMatching.test.mjs need playwright (not installed locally); not run, to be proven on the coordinator's CI.
NOTE: goal line reads "Your job is to answer: <question>, now look at this record: ..." versus Amr's "Your job is to <...>"; left as decided by the existing test.
No Apps, jobs, alerts, dashboards or Genie spaces created. No code change.
DONE 35b169f9e
