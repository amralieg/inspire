# WS-CUJ-C alertnr: D-AMR-07 alert with no recipient (C47-CUJ-C10)

Lane lane/c47_alert_norecipient (base integ32 7958f3bf). Fail-first c0338016 (lane/c47_alert_norecipient_failfirst), tip 1c1a3542.
Choice: in-app only (empty subscriptions, state still shown in the list), not forced paused: smallest change (recipient_list accepts [] or missing; form no longer blocks Save, plain note "No email address: no one will be emailed"). Paused checkbox stays the person's choice.
REQ rows: D-AMR-07; REQ-131 (plain words); rule 7 (never subscribe anyone). No ledger row edited.

| Id | Item | Branch | SHA | Status | Evidence |
|---|---|---|---|---|---|
| C10-NR1 | python: empty recipients saved, subscriptions [] , no destination, no SCIM lookup | lane/c47_alert_norecipient | 1c1a3542 | PASS after / FAIL before | before c0338016 run 1085810211046107: `FAILED tests/unit/v149_app_alerts_test.py::test_an_alert_saved_with_no_recipient_emails_no_one - AssertionError: {'error': 'add at least one email address to send the alert to'}`; after: not in failures of run 1017347279641342 |
| C10-NR2 | python v169 use-case alert save with [] | same | 1c1a3542 | PASS after / FAIL before | before: `FAILED tests/unit/v169_use_case_alerts_test.py::test_the_caps_and_recipients_are_checked_before_anything_is_saved - AssertionError: {'error': 'add at least one email address ...` |
| C10-NR3 | web (alerts.test.mjs) form says no one will be emailed, Save enabled, sends emails [] | same | 1c1a3542 | PASS after / FAIL before | before failed: "an alert with no email address says in plain words..." and "the form keeps only filters..."; after: both absent from failures |

Suites: `submit_ci.py <sha> --only python,shell --label c47c_alertnr`. Results: .../inspire_ci/c47/results/c0338016dc_20261208T124243Z (before), 1c1a3542e5_20261208T124244Z (after), base 7958f3bf85_20261208T120108Z.
New vs base on tip (python): only 3 embed-drift tests (v141 test_the_notebook_embeds_this_exact_shell..., v173 ...embed_gate_names_their_drift, v266 ...embedded_app_shell_matches...): expected, server/web src changed and embed/b64/notebooks are not committed; integrator regenerates (--regen). Base-only failure fixed on tip: req478 (timeout flake).
Shell: the shell suite fails heavily on base already. ~30 extra shell failures (style draws at 1280/1440, Ask Genie...) appear identically on the test-only commit c0338016 (no src change), so they are not caused by the app change (base run vs these runs differ, env/flake); a rerun after regen is advised. Note "a new alert picks what to watch..." fails on base too.
Commit message of the app commit says "+3 src"; actual diff is 4+/4- (net 0).
