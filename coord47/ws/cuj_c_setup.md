# WS-CUJ-C setup facts (builder 'setup'); other builders poll this file

| Fact | Value | Status |
|---|---|---|
| App | inspire-rc2g-uae, https://inspire-rc2g-uae-3642885996758754.14.azure.databricksapps.com, v1.6.2-rc.7 | live |
| Our Discover session | 1796675406462621738 (run job run 255881602235126), business name `c47c_run1`, launched 20:30Z via walk SP (inspire_test_nonadmin), tables inspire_kinds_rc7.c47_walk.{sales_transactions,sales_franchises,sales_customers} | FINISHED 20:46Z (job run SUCCESS), 10 use cases |
| Launch walk | job run 349829227714146, results /Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47c_setup_launch_20261207T202341Z | 12/12 PASS |
| Picked use cases (session 1796675406462621738, Review rows by title; ids to follow from wizard) | #1 Flag Duplicate Sales Entries (Controls Testing), #2 Flag Unusual Sales Transactions (Anomaly Detection), #7 Coach Underperforming Franchises (Peer Benchmarking); no long history window | PICKED, builds PENDING |
| Wizard finding | /implement/context took >20 s on first open: wizard shows 'The use case did not load in time' (ImplementWizard.jsx:456 WIZARD_LOAD_TIMEOUT_MS 20000, :760); Try again needed | open |
| WS-DEPLOYWALK session (read only) | 179667240474257831 finished, bakehouse 17 days history | read only |

## F01 evidence (wizard 'did not load in time', C47-CUJ-C-F01)
- Client timeout: app/frontend/src/pages/ImplementWizard.jsx:456 WIZARD_LOAD_TIMEOUT_MS = 20000, fires at :760 (setLoadStalled), text at :1488 'The use case did not load in time'.
- Walk c47c_setup_explore 20261207T213243Z (run 5 of the explore series; results walk.log): GET implement/context 200 took 27530 ms (first open, aborted by the 20 s timer) and 20323 ms (second, still stalled), after 'Try again' 3495 ms. Concurrent: implement/live 9725 ms, merge-targets 15956 ms, usecase-assets 1633 ms, history 1908 ms. Earlier open (20:5x): context 7310 ms (loaded), first-ever open stalled at 6 s+20 s. So context is slow when cold/contended; Try again then hits the cache.
- Same walk after loading: Advanced path step 2 'What to deliver' shows 'The App cannot read its sources yet, so the build cannot start. Grant access first' + Request Access; GET implement/preflight 6.6 s (x2). Build blocked (known refusal).
