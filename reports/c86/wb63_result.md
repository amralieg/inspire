REQ-048 NOT-WALKABLE dc1836acb-or-later dev; acceptance is a scheduled run over a 30M-row table (D-NO30M), no UI path. Proof instead: fix 43462743e on origin/dev, pin tests app/agent/tests/unit/scheduled_refresh_hang_test.py 6 pass on dev, 6 error on 43462743e^ (builder h048 result).
REQ-071 NOT-WALKABLE a CI leak step, not a UI flow. Proof instead: the CI leak job green on a dev push (ledger row cites run 50106882394); builder q071 fix 53190cfaf (ledger scrub) is on scratch/c98_q071 and still waits for merge.
REQ-0847 NOT-WALKABLE a CI leak gate, not a UI flow. Proof instead: 4e0925c14 on origin/dev, ledger_leak_gate_test 39 pass, ledger_publish.py --check exit 0 (builder h0847 result).
REQ-460 PENDING needs two built MVPs sharing one App on the installed build
REQ-768 PENDING needs a finished discovery session on the installed build
WAITING install-run my-gcp finish drive_install of v1.6.2-rc.9 (dry-run of dev 484920d7a) as App inspire-c98-wb63, then submit journey start for a discovery session
