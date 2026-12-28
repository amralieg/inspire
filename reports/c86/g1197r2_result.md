# g1197r2 REQ-1197
Step 1: origin/dev (cbd61fded) already satisfies the code side of the row. Product fixes: REQ-004 1e417f4e5 (frontend/test/ui/req004MoneyFieldsVisible.ui.test.mjs), REQ-022 2b91683c7, 2279474fc, 6288b868d, bdb28e583. The walker defect (B06 demanded Dashboard and Alert the build header does not list) is fixed by cfedb3e1b; app/scripts/live_walk/test/mvpChecks.test.mjs passes 20 of 20 on dev. No code change on this branch.
Checks run here on dev: mvpChecks.test.mjs 20 pass 0 fail; noCompanyNames 11 pass 0 fail; notebook cmp clean. req004MoneyFieldsVisible.ui.test.mjs not run locally (clone has no node_modules, vite missing); per the serverless CI hold it is proven on GitHub CI, not by me.
REQ-1197 FIXED scratch/c98_g1197r2 cbd61fded no code change; fixes are on dev (SHAs above). NOT proven live on an installed build.
REQ-004 NOT-WALKABLE no walk row opens the Measure editor on a built MVP; adding one needs a fresh my-gcp install, Discover and a full MVP build (hours of runs). Product proof: req004MoneyFieldsVisible.ui.test.mjs on dev.
REQ-022 NOT-WALKABLE no walk row reads the MVP scope on a built MVP; same prerequisite. Product proof: 2b91683c7 and its gate test.
NOT worked on: new walk rows for REQ-004/REQ-022, any install or run. D-33: created no App, job, alert, dashboard or Genie space; nothing to delete.
DONE 3796e6c8a
