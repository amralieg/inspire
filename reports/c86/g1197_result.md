# g1197 REQ-1197
Step 1: origin/dev (d28e84d1d) already satisfies the code side of the row. Product fixes: REQ-004 1e417f4e5 (req004MoneyFieldsVisible.ui.test.mjs), REQ-022 2b91683c7, 2279474fc, 6288b868d, bdb28e583. Walker defect (B06 demanded assets the build header does not list) fixed by cfedb3e1b, an ancestor of dev; its test app/scripts/live_walk/test/mvpChecks.test.mjs passes 20 of 20 on dev, no code change needed on this branch.
REQ-1197 FIXED scratch/c98_g1197 d28e84d1d no code change; fixes are on dev (see SHAs above). NOT proven live: REQ-004 and REQ-022 on an installed build.
REQ-004 NOT-WALKABLE no walk row opens the Measure editor on a built MVP; a row needs a fresh my-gcp install, Discover and a full MVP build (hours of runs), not started this hour. Product proof: req004MoneyFieldsVisible.ui.test.mjs on dev.
REQ-022 NOT-WALKABLE no walk row reads the MVP scope on a built MVP; same prerequisite. Product proof: 2b91683c7 and its gate test.
NOT worked on: new walk rows for REQ-004/REQ-022, any install. D-33: created no App, job, alert, dashboard or Genie space; nothing to delete.
DONE 306722c95
