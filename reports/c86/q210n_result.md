Summary: REQ-210 (High) bundles three symptoms. On origin/dev 86ad7a2fa: (1) candidate-name leak in published Genie artefacts = REQ-202, ledger DONE, LIVE-PASS; (2) side App "-v2" = REQ-235 keep-previous design, ledger DONE, LIVE-PASS; (3) v7 side-App Genie check "outside this use case" = REQ-238, code on dev (implement_use_case_root/implement_use_case_table, inspire_lib.py:5399-5410, suffix __candidate|__vN share the table root). Missing on dev: nothing in code; missing is a live re-walk of (3) (REQ-238 ledger row still HANDOFF).
REQ-210 PASS code+test evidence on dev 86ad7a2fa: rc2_fix_use_case_views_test.py + rc2_fix_candidate_leak_test.py + rc2_fix_versioned_views_test.py = 35 passed (local, python3.12 venv with pytest+sqlglot). Earlier q210 result (019f6342f) agrees: duplicate of REQ-202/REQ-235.
REQ-210-1440x900 BLOCKED not walked: the symptom only appears on a vibe rebuild that publishes a side App (full install + discovery + MVP build + rebuild, hours); a smoke walk of the home screen would not prove it. No screenshot, no scratch App.
REQ-210-1280x800 BLOCKED not walked: same reason.
Created: no App, job, Genie space or dashboard (D-33: nothing to delete). Skipped: nothing destructive.
Open: live re-walk of the rebuild belongs to REQ-238 (lifecycle.mjs vibe-change step); close REQ-210 with it.
DONE 86ad7a2fa
