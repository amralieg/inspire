REQ-1385 ALREADY-ON-DEV 09052c2f5 (guard) + 02521850d + 22b3898d0 (unreadable-table refinements), test app/scripts/live_walk/test/tablesGuard.test.mjs: 8 pass, 0 fail on origin/dev febd13410.
REQ-1385 ON-DEV: the walk journey refuses a one-table scope before ticking (Classify needs two readable tables), which was the root cause of the W05 Links wizard walk stall (C90-W05-LINKS). Test is red on 09052c2f5~1 (tablesGuard.mjs does not exist there) and green on dev. Original live proof: fixw05links4 W03-W09 PASS at 1440x900 and 1280x800, build c048bab06 (on dev), runs 263897335479081, 671313246520492.
APP none (no code change needed; dev already fixes it)
Not walked: no new live run (REQ-1481 hard stop, no App created). Created no Apps, jobs, alerts, dashboards or Genie spaces.
DONE febd13410
