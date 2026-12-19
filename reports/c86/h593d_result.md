# h593d (REQ-593d, High feature)
Step 1: origin/dev 85941850f already satisfies the row. Fix commits all ancestors of dev: 9ecb99a66, 1618cf5a1, 0a4a43a06, 246f1e650, 76700f898, bb6452e44 (also d202936dc, 6debf32d3). Ledger row REQ-593d evidence (C102 08:16Z) says the row is satisfied on dev d21cbbed3. No code change needed, no new test needed (existing r593/req593 tests cover it).
Step 3: live proof exists from walk branch scratch/c98_w593dr12 (result DONE 7b891e729), on dev build v1.6.2-rc.9 (origin/dev 1f47cb151), scratch App since deleted (D-33 done there). Not re-walked on my-uae: the same dev code was already walked live; that walk ran on my-gcp, not my-uae (deviation from step 3, no new run submitted, no resources created by this session).
Evidence from w593dr12:
- Discover as person, desktop 1440x900: run 606814785604456 PASS (J01, J02, W01-W09, M01), 0 console errors, 0 4xx/5xx; unreadable table restricted_payroll not listed, no checkbox; scan cache holds only the readable table.
- Discover as person, laptop 1280x800: run 690833015232201 PASS, repeated on a fresh fixture with run 173497478373426 PASS.
- Build run-as: Build job run 885024423387792 and job 16548589919097 had creator and run-as equal to the App service principal, SUCCESS.
- Not part of REQ-593d: B05/B06 (MVP trusted/green) FAIL on synthetic fixture (acceptance ARI below 0.6), recorded in w593dr12.
Created by this session: nothing (clone only under ~/c98w/h593d).
REQ-593d PASS 85941850f dev satisfies the row; live walks w593dr12 (my-gcp, rc.9) Discover-as-person 1440x900 and 1280x800 PASS, Build run-as App SP PASS; not re-walked on my-uae.
DONE 85941850f
