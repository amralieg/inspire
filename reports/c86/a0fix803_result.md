REQ-803 PASS cause: the REQ-418 native row-filter/mask check read one table info per table (50 extra calls per 50-table launch: 201 > 160); fixed in a198055a0, req803Scale.test.js unchanged and passing locally; REQ-803 check bound (200 listings) kept by reusing the per-request schema listing instead of a new one
REQ-418 PASS native row filter / column mask still found (spIdentity.test.js unchanged, passing); new req418NativeListing.test.js fails before (50 per-table reads) and passes after; 53 files holding REQ-803/REQ-418 run 3 at a time: all pass except personReads.test.js (2 tests), which fails identically on origin/dev (pre-existing, not from this change)
REQ-1389 PASS no change to its diff (merged as is); its tests in the 53 files pass
CI run 50344416743 (ci on scratch/c98_a0fix803 @ a198055a0) queued; the coordinator watches it
Created: no Apps, jobs, alerts, dashboards or Genie spaces. Temp worktree removed.
DONE a198055a0
