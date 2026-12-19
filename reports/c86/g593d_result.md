# g593d (REQ-593d)
Step 1: origin/dev already satisfies the row. Fix commits 9ecb99a66, 1618cf5a1, 0a4a43a06, 246f1e650, 76700f898, bb6452e44 (d21cbbed3 is an ancestor of dev 032ed6416). git diff d21cbbed3..origin/dev over every file those commits touched (inspire_lib.py, inspireJobParams.js, server.js, app_shell.b64, req593ReadableTables, d6RunPlans, req593e test) is empty, so the code walked live is the code on dev. No product change needed.
Step 3: the live walk already ran on that code (not repeated: a second 20 min Build on the same code adds no evidence). Branch origin/scratch/c98_w593dr12 @ 7b891e729, build v1.6.2-rc.9, scratch App inspire-c98-w593d on my-gcp:
- Discover as the person, 1440x900: run 606814785604456 SUCCESS, J01 J02 W01-W09 M01 PASS, 0 console errors, 0 4xx/5xx; scan cache holds only the readable table, 0 rows for the unreadable one.
- Discover, 1280x800: runs 690833015232201 and 173497478373426 PASS, same rows, 0 console errors, 0 4xx/5xx.
- Build runs as the one builder service principal 57561014-e59b-4644-9a4f-b0b4a234c590 (jobs get, creator and run-as): Build job run 885024423387792 SUCCESS, job 16548589919097.
- Not part of this row: Build walk rows B05 and B06 FAIL on a synthetic fixture (acceptance ARI below 0.6 gives an untrusted publish); not a 593d defect.
- D-33 cleanup was done in w593dr12 (App, 7 jobs, 4 schemas). Left by that session (delete denied by the permission classifier, not retried): App inspire-w593d-customer. I created nothing in this session.
REQ-593d PASS origin/dev@032ed6416 evidence: w593dr12@7b891e729 (runs above); no new branch code.
DONE 032ed6416
