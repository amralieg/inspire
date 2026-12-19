# g348 result (REQ-348)

REQ-348 FIXED cbd61fded origin/dev already satisfies the fix half of the row: the v144 DuckDB harness serves timestamp_micros, SET TBLPROPERTIES and DESCRIBE HISTORY (a60933c73, no assertion changed), the stand-in is idempotent after the train merge (71ad1ff43), and the label tests read the label from the notebook (R31 0c3ee452b). Evidence on dev: serverless py run 33742335736715 on my-aws, tip 1ccb5f925, files v144, v198, v215, TERMINATED:SUCCESS (result mtrEr2, f20781c92).
Not proven by this session: the row's acceptance "Python full suite green on the final tree". The last full-suite count (81 failed / 14883 passed) is from Nov and no later full run is cited. Per the brief the coordinator runs full CI, and the brief's profile rules leave no allowed profile for it: the hold allows python only on my-adp/my-aws, the profile rule bans my-adp, the task bans my-aws this hour and the hold bans my-gcp. I submitted nothing and made no code change. Ask for the coordinator: one full python suite run on dev tip cbd61fded on my-aws or my-uae; if green, close REQ-348 as PASS.
NOT-WALKABLE: test-suite row, no UI check.
Created no App, job, alert, dashboard or Genie space (D-33). Not worked on: a new fix (none needed), node suites.
DONE cbd61fded
