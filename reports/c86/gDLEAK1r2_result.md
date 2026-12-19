# gDLEAK1r2 result (D-LEAK-1, Critical)

D-LEAK-1 NOT-WALKABLE scratch/c98_gDLEAK1r2 cbd61fded. Fix already on origin/dev: 16a55b910 (ledger publisher refuses to publish without the private names file; ledger republished with names masked). Evidence at dev cbd61fded: noCompanyNames.test.js 11/11 pass; ledger_leak_gate_test.py 39 passed; refusal at app/scripts/ledger_publish.py:457-459. No code change needed; no live walk (publish-script and history property, no UI).
Not done (destructive, needs Amr): the leaked commit stays in dev history until a dev force-push removes it; this builder never force-pushes. Listed for the coordinator's amr-asks.sh.
Created assets (D-33): none (no App, job, alert, dashboard or Genie space; scratch venv in my own work folder only).

DONE cbd61fded
