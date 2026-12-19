# c104w105r2: REQ-AUD-05, REQ-AUD-06, REQ-AUD-07

Findings from the code review of origin/dev aa1381c5c (no code change needed so far):
- REQ-AUD-05: in-app Request for Access dialog with copy-paste fallback is on dev (REQ-311/313, walked live at dev afa25caf1; guard test 84aa20cdf). Components: app/frontend/src/components/WaitingForAccess.jsx, RequestAccessBar.jsx, PermissionRequired.jsx.
- REQ-AUD-06: three-person CUJ test on dev (2e2943027), app/backend/test/req_aud06_three_person_cuj.test.js; a live walk needs three identities, only one available.
- REQ-AUD-07: Results tabs are centered across the top (app/frontend/src/components/results/ResultsNav.jsx, className justify-center; Business/Assets fold into Overview, REQ-568).

Build: v1.6.2-rc.9 dry-run release from branch head 72c32a1 (wheels via proxy, leak scan 0 hits); installer job submitted on my-gcp for scratch App inspire-c98-c104w105r1 (catalog amrali_wwi, workspace folder c98c104w105r1). Created so far for D-33 cleanup: that App (when the installer creates it). No fixtures created yet.

## c104w105r2 walk (build v1.6.2-rc.9 dry-run from 72c32a1, scratch App on my-gcp, catalog amrali_wwi, installer run 593470048967719 SUCCESS)
SETUP-SKIP PASS /api/defaults envSkipsSetupWizard=true, no Setup Wizard text on home, 1440x900 and 1280x800, 0 console errors, 0 4xx/5xx, served assets index-BWby2VSo.js and index-BHxzpTyg.css, walk run 355110897298998, shots SETUP-SKIP_desktop.png / _laptop.png
REQ-AUD-05 PASS Start > Start New Discovery > Data > Let me choose: an unreadable catalog shows "No access", cannot be ticked and carries its own in-app Request Access button; both viewports, 0 console errors, 0 4xx/5xx, walk run 944894256653419, walk walkaud05.mjs (test: 7ad91b48f). Caveat: the catalog listing answer was marked unreadable in the browser (page.route) because the walk identity can read every catalog; nothing was sent.
REQ-AUD-06 BLOCKED a live walk needs three separate sign-ins (A installs/runs, A installs/B runs, B builds/C runs) and only one identity exists; the standing test app/backend/test/req_aud06_three_person_cuj.test.js is on dev (2e2943027) but did not run here: local run fails with "Cannot find module 'express'" (no npm install on this worker); serverless CI runs it.
REQ-AUD-07 FAIL results tabs (Use cases, Overview) are centred horizontally (strip centre 720 of 1440, 640 of 1280) but sit at y=532 (1440x900) and y=552 (1280x800), below the run summary and KPI cards, not at the top of the page; walk run 458044780908736, shot REQ-AUD-07_desktop.png. First file to look at: app/frontend/src/components/results/ResultsNav.jsx and the parent that renders it above the summary block. The 260 px "top" threshold is mine; Amr's words are "at the top middle of the page".
Lines added/removed: src 0/0, tests+walks 49/0 (walkaud05.mjs, walkaud07.mjs, test/walkaud07.test.mjs).
D-33 cleanup: deleted App inspire-c98-c104w105r1 (confirmed "does not exist"), deleted workspace walk folder c98c104w105r2. No jobs, alerts, dashboards, Genie spaces or schemas were created. Not removed: installer workspace folder c98c104w105r1 and the installer's shared bundle folder (owned by the installer; delete only with uninstall).
DONE 000978a45
