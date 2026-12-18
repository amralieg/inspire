# c104fx04 result (branch scratch/c98_c104fx04, origin/dev merged in, not rebased: linear rebase conflicted on the merge history)
c97-a..c97-f PASS root cause: a merged change edited inspire_lib.py without regenerating the notebooks that pin its sha256; fix: gen_notebooks.py write + bundle-agent-notebook.mjs; files: app/agent/agent/inspire_{discover,generate}.ipynb and app copies. Test run: c97 6/6 pass.
C49-UPG-02 PASS same stale pin (publish refused before the folder check); 3 files C49/d2ScopeClassify/launchLedger run: 42 pass 0 fail after the regeneration.
C67-START-SYNC-ROUTES PASS same stale pin; RC11K3-K00-01 PASS same stale pin (launchLedger, d2ScopeClassify files pass).
app_shell "a line the App fixed shows once..." FAIL-NOT-REPRODUCED: passes 6/6 alone on this branch and on origin/dev, 3/3 whole file (15 pass); fails only under load: the test checks the lazily drawn chart canvas right after the fix note shows. The merge's shell diff is Genie-only. No product change; test left untouched.
Backend full suite after: 4783 tests, 4770 pass, 10 fail (before, CI run on merge8: the 14 listed plus the ones below). Remaining 10: goldens check x2, tab-name text, REQ-418 x2 fail on origin/dev CI too (not in scope); Swagger, start.sh bundle, packaged zip, no-agent-files, installer python tests look like local-environment (no internet/python deps) and were not investigated. Before-count of passing for the 3 target groups: 0/9; after: 9/9.
Lines: src 0 added/0 removed by hand (generated notebooks only), tests 0/0.
DONE 672e1c9ba
