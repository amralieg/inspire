# c104w101 result (REQ-595e, REQ-700-c27, REQ-752-c27)
Branch scratch/c98_c104w101 from origin/dev aa1381c5c. No source change needed: all three rows are already on dev.
- REQ-595e: on dev, app/backend/lib/buildDiagnostics.js (report: step, error class, code, versions, states, timings), route implement/diagnostics in implementRoutes.js, pin test app/backend/test/c47pin_REQ-595e.test.js (389411987). Live walk pending.
- REQ-700-c27: on dev a8da2df4b (signal gap readout), tests app/frontend/test/req700c27SignalGaps.test.mjs, app/agent/tests/unit/req700c27_signal_readout_test.py. Not walkable without an LLM run that leaves a role column unread (ledger evidence C102). Live walk pending.
- REQ-752-c27: on dev 07305b104 (header score box, no value box), test b421b577a, app/frontend/test/ui/req545HeaderActions.ui.test.mjs. Live walk pending.
Fixture: schema amrali_wwi.c98_c104w101_src (customers, products, orders, events; plus scratch table t0) on my-gcp.
Local node tests cannot run here (no node_modules); proof is the installed build.
Lines added/removed: src 0/0, tests 0/0.
BUILDING dry-run release v1.6.2-rc.9 (it/release.log), then install on scratch App inspire-c98-c104w101 (my-gcp).
