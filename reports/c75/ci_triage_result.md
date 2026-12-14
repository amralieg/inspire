ci_fix574b CLEAN-UNKNOWN WAITING (run still RUNNING)
ci_fixrepo NEW-REDS frontend_37of64 (monitor test reqAud01dDiscoverReview 0 !== 1), installer_1of1 (test_the_data_catalogs_are_a_notebook_widget...); funit_1of6 red is the same on dev; REQ-806 timing in frontend_37of64 is the same on dev (3551 ms vs 4456 ms)
  - frontend_37of64 monitor test: NOT-CAUSED. The branch only moves reports/ and edits one reports test. Dev commit 78455bf238 (not in the dev baseline 5f380d04ef, present in dev head and in the branch) makes useAutoValue require session.mayEdit === true; the test fixture SESSION has no mayEdit, so the Monitor run review never fires. No dev CI run at that head exists yet, so REQ-1011 evidence is the code diff only; the fix is mayEdit: true in the fixture (a decided-test change, needs Opus approval, not made).
  - installer_1of1: NOT-CAUSED. It reproduces on origin/dev head locally (python -m unittest discover -s test -p test_starter.py, in app/installer). Dev commit c9f1706a9b (not in baseline 5f380d04ef) makes inspire_installer.py fail when the entry returns None; the test's fake entry (seen.append) returns None. No dev CI run at that head exists yet, so REQ-1011 evidence is the local repro; the fix is a fake entry that returns a context dict (decided-test change, not made).
  - funit_1of6 (strategy PDF timeout, c27PdfSize and c28Crisp): NOT-CAUSED dev run 1058177750927259 (task run 159629062424954, same 120000 ms timeout).
ci_fixmvpstall WAITING
ci_walkscripts2 WAITING
ci_fixwalkplan WAITING
Baseline dev run 1058177750927259 (head 5f380d04ef, older than dev head): red tasks after retries: backend_1to4of4, checks_1of1, frontend_35/43/56/57/58of64, shell_3of12. fixrepo shares backend_1to4of4, checks_1of1, frontend_57of64.
No branch-caused reds, so no fix branch.
DONE f17ad3b5c2
