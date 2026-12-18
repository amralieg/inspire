# q570 result (REQ-570, Low feature)
REQ-570 step1 origin/dev already satisfies the row: Documents lists overall Excel, PDF, PPTX; infographic offered per use case only (0ffbc88f2, ec0a7e63e, c2aa4f63b; each-use-case default tick 8c6e67f2f). Branch scratch/c98_q570 = origin/dev 7f39d5885, no code change needed.
REQ-570 test: app/frontend/test/c28Dialog.test.mjs 21/21 pass on 7f39d5885 (node --test, after npm ci).
REQ-570 live walk on my-aws: build + install in progress (scratch App inspire-c98-q570).
REQ-570 build: dry-run release v1.6.2-rc.7 from origin/dev 7f39d5885 (leak scan 0 hits), installer job submitted on my-aws, scratch App inspire-c98-q570, catalog amr_ali_cat, workspace folder /Users/<me>/c98q570/v1.6.2-rc.7.
REQ-570 r1: installer run 993552327088867 TERMINATED:SUCCESS on my-aws; App inspire-c98-q570 RUNNING (https://inspire-c98-q570-7474654331476930.aws.databricksapps.com); no active job of its service principal. Probe run 321167041712051 lists existing sessions.
WAITING 295986275677576 my-aws when TERMINATED: export /Workspace/Users/amr.ali@databricks.com/c98q570/walks/q570r1_20261218T163247Z (results.json, shots/, walk.log), commit REQ-570 PASS/FAIL rows per viewport (1440x900, 1280x800; walk570.mjs), then delete App inspire-c98-q570, its jobs and the c98q570 folder (D-33), end DONE
