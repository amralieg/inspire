# gDLEAK1 result (D-LEAK-1, Critical)

D-LEAK-1 NOT-WALKABLE scratch/c98_gDLEAK1 d28e84d1d. Fix already on origin/dev: 16a55b910 (ledger publisher refuses to publish without the private names file; republished with names masked). Evidence at dev d28e84d1d: noCompanyNames.test.js 11/11 pass; ledger_leak_gate_test.py 39 passed (venv pytest); publisher refusal at app/scripts/ledger_publish.py:460; ledger.md and CLAUDE.md carry no planted-name pattern. No code change needed, no live walk (the row is a publish-script and history property with no UI).
Not done (destructive, needs Amr): the leaked commit stays in dev history until a dev force-push removes it; this builder never force-pushes. Listed for amr-asks.sh as the coordinator's step.
Created assets (D-33): none (no App, job, alert, dashboard or Genie space; scratch venv /tmp/gdl_venv only).

DONE d28e84d1d
