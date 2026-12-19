# h238: REQ-238 (High)

Step 1: origin/dev 32288d39c already satisfies the row. implement_use_case_root / implement_use_case_table (app/inspire_lib.py:5402,5407, mirrored byte-identical in app/agent/agent/inspire_lib.py) treat __candidate and __v<N> views as part of the use case. Closing grep, every ownership check calls it: app/inspire_lib.py lines 19522, 22082/22088, 23718, 28319, 64652. Fix commit c7a4d5164 (P56 943c8b4e0). No code change needed, so no new test.
Test: app/agent/tests/unit/rc2_fix_use_case_views_test.py 23 passed (venv with pytest and sqlglot). noCompanyNames.test.js exit 0.
Earlier attempts: wb17r3/wb17r2 BLOCKED (no vibe-keep side output); c104w89r5c1r5 WAITING on my-uae walk runs 929166718423931 and 596590832452434. Both runs ended SUCCESS, but their results folders under /Workspace/Users/.../walks no longer exist and the scratch App inspire-c98-c104w89r5c1 is already deleted, so their PASS/FAIL cannot be read. I did not rebuild: the walk needs a full Discover plus MVP build (hours) with no UI screen of its own.

REQ-238 PASS origin/dev 32288d39c code and unit evidence (23 passed, closing grep above)
REQ-238 NOT-WALKABLE origin/dev 32288d39c backend ownership check inside the Genie Agent of a vibe-keep side App; no screen to screenshot at 1440x900 or 1280x800; the c104w89r5c1r5 walk results were lost, not read
D-33: created no App, job, alert, dashboard or Genie space; nothing to delete.
DONE 091d74b95
