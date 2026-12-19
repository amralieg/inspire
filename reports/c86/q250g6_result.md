# q250g6: REQ-250 (High), segment explorer reads only the use case's own companion tables
REQ-250 PASS-BY-TEST scratch/c98_q250g6 e32c4d1626f17b43967e56161967f394d1533fca: origin/dev already delivers the row (4ad5700d2 + 63622dc3d; later 0e23463ba, f72623785). implement_written_reads gives the App fit check, dashboard check and alert check one allowed list. No code change made.
Serverless proof: run 775188140269537 on my-adp, suite py at e32c4d162, files fx71_segment_companions_test, c46_left_out_companion_test, rc2_fix_app_fit_companions_test: 13 passed, run SUCCESS.
REQ-250 live N06-U01 publish NOT-WALKABLE: needs a full discovery and MVP build of that use case; no UI walk script covers it (same finding as q250n and q250s). Row stays HANDOFF for a scheduled live publish run.
D-33: nothing created on any workspace (no App, job, alert, dashboard, Genie space).
DONE 03ebb93781db91cbe270b0f0ef6f81c7eed00f12
