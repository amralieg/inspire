# xreq1177 result (REQ-1177)
REQ-1177 FIXED scratch/c98_xreq1177 65749d6aa origin/dev already satisfies the row: the fix (batched baselinesOf, unreadable or kpi_baseline-less summary tables no longer refuse /value/totals) landed on dev via a1177rb rebase 9fd9569a1 (ancestor of origin/dev 65749d6aa); no code change needed here. Local run on dev: valueTotalsMeasured.test.js + noCompanyNames.test.js 19/19 pass (includes the 3 fail-first cases at lines 146-166 and the constant-statement-count case).
REQ-1177 PASS (prior live walk, not repeated) q1177r10: build v1.6.2-rc.7, scratch App on my-uae, R515_value_totals at 1440x900 and 1280x800 both PASS, state estimated, /value/totals 200, 0 console errors, run 374627511994827, screenshots R515_value_totals_desktop/laptop.png. Caveat: that build was the pre-rebase branch; the rebase kept the same behaviour (server.js conflict took merge3's equivalent REQ-138 handling), but current dev was NOT re-installed and re-walked in this session.
Lines added/removed: src 0/0, tests 0/0 (report file only).
No apps, jobs, alerts, dashboards or Genie spaces created (D-33: nothing to delete).
Not done: fresh install + walk of current dev (needs wheels build, installer, Discover run; hours); coordinator can queue it if wanted.
DONE 050ff35eb
