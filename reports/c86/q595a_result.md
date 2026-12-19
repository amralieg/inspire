# q595a result (REQ-595a, sort use cases by value a year)
REQ-595a FIXED scratch/c98_q595a f039e503e already on origin/dev: 3cf2a58aa/8ff8bfcd2 (value sort, missing value last), a861155d6+cf30261f7 (phone "Sort by" select, fail-first test req595aPhoneSort.ui.test.mjs). No new code needed.
Evidence: local run on dev f039e503e, node --test req595aPhoneSort + req512SortHeaders = 5 pass, 0 fail (T-595-01 opens on value highest first; T-595a-phone 390 px select reorders and drives aria-sort, desktop has no extra control; S1-S3 header sort).
Live walk NOT done: the Review list needs a completed scored run in the scratch App, and none exists on my-gcp; building one is a full discovery run, outside this row's scope. The UI test drives the real built frontend in a browser against fixture data. Coordinator: decide whether the fixture proof is enough or queue a walk after a run exists.
Created: no Apps, jobs, alerts, dashboards or Genie spaces (nothing to delete).
Not done: no 1440x900 / 1280x800 screenshots, no installer run.
DONE f039e503e
