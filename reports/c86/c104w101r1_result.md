# c104w101r1 result (continues c104w101) (REQ-595e, REQ-700-c27, REQ-752-c27)
Branch scratch/c98_c104w101 from origin/dev aa1381c5c. No source change needed: all three rows are already on dev.
- REQ-595e: on dev, app/backend/lib/buildDiagnostics.js (report: step, error class, code, versions, states, timings), route implement/diagnostics in implementRoutes.js, pin test app/backend/test/c47pin_REQ-595e.test.js (389411987). Live walk pending.
- REQ-700-c27: on dev a8da2df4b (signal gap readout), tests app/frontend/test/req700c27SignalGaps.test.mjs, app/agent/tests/unit/req700c27_signal_readout_test.py. Not walkable without an LLM run that leaves a role column unread (ledger evidence C102). Live walk pending.
- REQ-752-c27: on dev 07305b104 (header score box, no value box), test b421b577a, app/frontend/test/ui/req545HeaderActions.ui.test.mjs. Live walk pending.
Fixture: schema amrali_wwi.c98_c104w101_src (customers, products, orders, events; plus scratch table t0) on my-gcp.
Local node tests cannot run here (no node_modules); proof is the installed build.
Lines added/removed: src 0/0, tests 0/0.
Build: dry-run release v1.6.2-rc.9 of branch head f58f8ee (agent notebook identical to App copy), wheels via internal pypi proxy, built under it/ on worker inspire-w13 (not persisted).
Install: drive_install.py submitted installer run 407271458920849 on my-gcp into scratch App inspire-c98-c104w101, catalog amrali_wwi. Settings JSON ~/rcset_c104w101.json (extra_leak_pattern and assets_cache keys were needed; assets must be the extracted tar tree; rc_release takes the repo root twice).
Walk rows REQ-595e REQ-700-c27 REQ-752-c27: not yet walked (no PASS claimed). Still to do: Discover run on schema c98_c104w101_src, D-33 cleanup of App and schema.
Continuation: installer run 407271458920849 FAILED on my-gcp: "App compute did not reach ACTIVE after 5 minutes (still STARTING)" (infrastructure, App compute slow start; compute is ACTIVE now). Resubmitted once from the same staged v1.6.2-rc.9 release on my-gcp (fixture schema lives there).
WAITING installer-resubmit my-gcp when the installer job ends SUCCESS: find its run id in the job list for my-gcp, prove wizard skipped, walk the three rows at 1440x900 and 1280x800, start Discover on c98_c104w101_src, then D-33 cleanup (App inspire-c98-c104w101, schema amrali_wwi.c98_c104w101_src)
