# rc.5 walk results (inspire-kinds-rc7, my-uae)

Walk lead run, 09:19 to 10:37 GMT. App: https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com/ (agentVersion v1.5.2, deployment confirmed by coordinator as rc.5).

## Happy path

| Step | State | Evidence |
|---|---|---|
| Discover on samples.bakehouse + pax_profile, 4-level strategy | 🟢 PASS | Discover job run 112513610893123, TERMINATED SUCCESS. Session 179447559083574586. |
| In-App copy for samples (REQ-038) | 🟢 PASS (copy works) | Launch blocked with "Copy the samples tables into a schema you own". Clicked "Copy into inspire_kinds_rc7._inspire"; the block cleared. Note: the button label differs from the brief's "Copy it now". |
| Use cases | 🟢 PASS | 27 use cases, 6 domains: Customers 6, Reviews 8, Franchises 5, Revenue 3, Passengers 3, Fraud 2. |
| Tables resolve | 🟢 PASS | Primary tables are inspire_kinds_rc7._inspire copies plus inspire_kinds.airline_e2e_rc4.pax_profile. |
| Value at stake in money | 🔴 FAIL | 4 of 27 measured, all with currency null. Money KPI counted: 0. 23 "Value not measured yet". |
| Build now on one use case | 🔴 FAIL | Build N03-U03 run 365493109797566 (job 817423634548531), TERMINATED SUCCESS at 10:35, but notebook result "Completed with warnings: 1 artifact step failed: Implement Use Cases". Card: "0 of 1 MVP ready, 1 failed or stopped". |
| MVP publishes, App opens | ⚫ NOT RUN | No App created for this build. |
| Ask Genie answers | ⚫ NOT RUN | No App. |

Build run progress: finished before the 10:40 cancel point, so no cancel was sent (cancel script PID 77977 left armed; it breaks on a terminal state).

## Walk rows (REQ-019, 020, 023, 063, 104, 105, 110, 111)

⚫ NOT RUN on rc.5. Reason: no published MVP App on rc.5, and the coordinator stopped new jobs at 10:16 for the rc.6 install.

## Tags (rc.5 build and Discover jobs)

Job tag keys carry the dbx_inspire_ai_ prefix: business, launcher_source, notebook, run_type, session, session_id, test, type, usecase_id, usecases, version, spec_version (build). Plus unprefixed inspire_version. No app_name, asset, genie or dashboard keys on the jobs.

system.query.history and system.billing.usage: INSUFFICIENT_PERMISSIONS for this identity.

## Open items

- MVP build "Implement Use Cases" artifact step failed on rc.5 (N03-U03). Root cause not diagnosed (no time before the stop).
- Value at stake in money: 0 counted on the rc.5 run (currency null on all measured cards).
- Copy label differs from the brief's "Copy it now".
