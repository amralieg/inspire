# c104w105: REQ-AUD-05, REQ-AUD-06, REQ-AUD-07

Findings from the code review of origin/dev aa1381c5c (no code change needed so far):
- REQ-AUD-05: in-app Request for Access dialog with copy-paste fallback is on dev (REQ-311/313, walked live at dev afa25caf1; guard test 84aa20cdf). Components: app/frontend/src/components/WaitingForAccess.jsx, RequestAccessBar.jsx, PermissionRequired.jsx.
- REQ-AUD-06: three-person CUJ test on dev (2e2943027), app/backend/test/req_aud06_three_person_cuj.test.js; a live walk needs three identities, only one available.
- REQ-AUD-07: Results tabs are centered across the top (app/frontend/src/components/results/ResultsNav.jsx, className justify-center; Business/Assets fold into Overview, REQ-568).

Build: v1.6.2-rc.9 dry-run release from branch head 72c32a1 (wheels via proxy, leak scan 0 hits); installer job submitted on my-gcp for scratch App inspire-c98-c104w105r1 (catalog amrali_wwi, workspace folder c98c104w105r1). Created so far for D-33 cleanup: that App (when the installer creates it). No fixtures created yet.
WAITING 593470048967719 my-gcp when the installer run ends SUCCESS: prove the setup wizard is skipped (defaults endpoint), then walk REQ-AUD-05/06/07 at 1440x900 and 1280x800 on the App; on failure read the run output with a Haiku subagent; then D-33 cleanup of the App
