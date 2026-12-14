fix420-root-cause PASS REVOKE_NO, REVOKE_YES was a tuple assignment; the installer test loader resolves only single-name constants, so unrevoked_drops (added in a1374901f) hit NameError in step_create_app_and_find_sp over an existing App. Now two single-name assignments. Closing grep: no other "A, B = " tuple constants in inspire_setup.py.
fix420-inspireSetup.test.js FIXED lane/c70_feat420 2ea4030d3: 15 pass, 1 fail (was 13/3 on a1374901f). The 2 named tests pass again; the 1 failure ("an incomplete install shows its banner and fails the job") is the same one that fails identically on dev fa9b795b8 (15 pass, 1 fail), so it is not caused by REQ-420. The brief listed it as passing on dev; it does not.
fix420-test_read_catalogs.py PASS 29 passed (python -m pytest -q -p no:cacheprovider, venv pytest)
fix420-prepush PASS noCompanyNames 9/9, notebook cmp ok, bundle script leaves no diff
fix420-livewalk BLOCKED not run: code-only fix; the coordinator runs full CI on serverless
No test edited. No new test added: the existing two installer tests fail before and pass after.
DONE 2ea4030d3
