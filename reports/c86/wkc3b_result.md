# wkc3b result (REQ-285, REQ-288), my-gcp, App inspire-c98-wkc3 reused (no reinstall)
Open MVP: mvp.mjs --no-start runs 604647502116670 (1440x900) and 19281009245506 (1280x800): B01, B04, B05 PASS, 0 console errors, no 4xx/5xx; Open MVP URL /#/build/1797560531473897088/AI001UC001. B06 FAIL "Dashboard, Alert not green": this use case builds only App, Genie and Notebook, so those two tiles read "Not in this MVP" (not a REQ-285/288 row).
MVP App (D-33, delete): inspire-live-walk-franchise (created by the wkc3 App service principal).
Row walk wkc3b_rows.mjs: run 1 (555289668262859) FAIL on my selector only (Accept button locator), rerun 214656244466917.
WAITING 214656244466917 read results.json in /Workspace/Users/amr.ali@databricks.com/c98wkc3-walks/wkc3brows_20261218T040100Z, write REQ-285/288 rows, then D-33 delete
