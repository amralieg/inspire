# q250n: REQ-250 (High), segment explorer reads only the use case's own companion tables
On dev (86ad7a2fa): the fix is already there. implement_written_reads (inspire_lib.py:33158) gives the App fit check, the dashboard check and the alert check one allowed list; call sites 28481, 28488, 66339, 67259; bundled notebook has 5 hits (cmp equal). Landed by 4ad5700d2 + 63622dc3d, extended by 0e23463ba and f72623785. Earlier result: origin/scratch/c98_q250s (same finding). Missing: only a live N06-U01 publish proof. No code change needed, none made.
REQ-250 PASS-BY-TEST (dev 86ad7a2fa): fx71_segment_companions_test, c46_left_out_companion_test, rc2_fix_app_fit_companions_test: 13 passed (sqlglot installed in a venv); noCompanyNames test 11 pass; notebook bundle cmp equal and bundle-agent-notebook.mjs leaves no diff.
REQ-250 viewport 1440x900 NOT-WALKED: no screenshot. The acceptance "N06-U01 App publishes" needs a scratch install plus a full discovery and MVP build of that use case; no walk script in app/scripts/live_walk covers it (lifecycle.mjs is the nearest). Not proven live; the row stays HANDOFF for a coordinator-scheduled N06-U01 publish run.
REQ-250 viewport 1280x800 NOT-WALKED: same reason.
D-33: nothing created on any workspace (no App, job, alert, dashboard, Genie space).
DONE 1cb8757abd5bc9a3c212d4687e8aa6e26bd5880c
