D-LEAK-1 ALREADY-ON-DEV 16a55b910 app/agent/tests/unit/ledger_leak_gate_test.py 39/39 pass (test_publish_refuses_without_the_private_names_file included); app/backend/test/noCompanyNames.test.js 11/11 pass on origin/dev fe8591650
D-LEAK-1 ON-DEV: ledger_publish.py exits with an error when INSPIRE_LEDGER_PRIVATE_NAMES is unset (fix 16a55b910); the existing refusal test is red with the publisher from 16a55b910^ (1 failed) and green on dev, so no new test is needed
D-LEAK-1 SKIPPED (destructive): removing the 20:41 publish commit from public dev history needs a dev force-push; only Amr can allow it. Listed for amr-asks.sh.
APP none (no code change needed)
Live walk: NOT-WALKED (row needs none). Apps, jobs, alerts, dashboards, Genie spaces created: none.
DONE fe8591650
