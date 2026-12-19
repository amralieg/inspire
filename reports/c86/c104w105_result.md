# c104w105: REQ-AUD-05, REQ-AUD-06, REQ-AUD-07

Findings from the code review of origin/dev aa1381c5c (no code change needed so far):
- REQ-AUD-05: in-app Request for Access dialog with copy-paste fallback is on dev (REQ-311/313, walked live at dev afa25caf1; guard test 84aa20cdf). Components: app/frontend/src/components/WaitingForAccess.jsx, RequestAccessBar.jsx, PermissionRequired.jsx.
- REQ-AUD-06: three-person CUJ test on dev (2e2943027), app/backend/test/req_aud06_three_person_cuj.test.js; a live walk needs three identities, only one available.
- REQ-AUD-07: Results tabs are centered across the top (app/frontend/src/components/results/ResultsNav.jsx, className justify-center; Business/Assets fold into Overview, REQ-568).

WAITING build-in-progress my-gcp build wheels (it/build.log), then rc_release --dry-run, drive_install, live walk
