# fixlaunch3d result (REQ-1245, C67-START-SYNC-ROUTES, REQ-1088)
fix branch: fix/c85_fixlaunch3d at 04103dfef (origin/dev c048bab06 + the product diff of merge 9d81a64a4: launchBoard.js, runPlans.js, server.js, launchLedger.test.js, comment-only line in c32Stab2.test.js). No report or scratch folder; root tree = .github .gitignore CLAUDE.md LICENSE README.md app inspire_installer.py.
red3 FIXED root cause: reports/c83/ committed at the repo root by the fixlaunch2/3 result commits; not brought in. repoRoot.test.js passes locally.
red5 FIXED same root cause as red3 (same test file, same stray folder).
red4 NOT-NEW already red on the dev baseline a35464e58d_20261215T152201Z backend_4of4 (stale 'POST /api/run/check' entry, red on dev without this change locally too); the redcmp mismatch was the duration suffix in the name. Not touched (test change = decided test; product fix out of scope). Open issue for the coordinator.
red1 NOT-CAUSED frontend fx94BuildBareRoute waitFor 1000 ms timeout under CI load; the branch changes no frontend file; baseline had the same class of timing reds (REQ-806 frontend_38, C-06 frontend_52). Re-check in new CI.
red2 NOT-CAUSED frontend dataFilterDialog (15.9 s, Copy not yet shown), same timing class, no frontend change. Re-check in new CI.
local: launchLedger + c32Stab2 + repoRoot 34/34 pass; noCompanyNames 9/9; notebook cmp equal; bundle no diff.
CI: run 103197983505964 my-gcp results /Workspace/.../inspire_ci/c47/results/04103dfefb_20261215T165323Z
D-33: created no App, job, alert, dashboard or Genie space (only the CI run, owned by the coordinator's CI).
WAITING 103197983505964 compare vs dev (baseline a35464e58d_20261215T152201Z); merge fix/c85_fixlaunch3d if only red4 and known flakes remain
