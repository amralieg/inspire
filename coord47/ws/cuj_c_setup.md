# WS-CUJ-C setup facts (builder 'setup'); other builders poll this file

| Fact | Value | Status |
|---|---|---|
| App | inspire-rc2g-uae, https://inspire-rc2g-uae-3642885996758754.14.azure.databricksapps.com, v1.6.2-rc.7 | live |
| Our Discover session | 1796675406462621738 (run job run 255881602235126), business name `c47c_run1`, launched 20:30Z via walk SP (inspire_test_nonadmin), tables inspire_kinds_rc7.c47_walk.{sales_transactions,sales_franchises,sales_customers} | FINISHED 20:46Z (job run SUCCESS), 10 use cases |
| Launch walk | job run 349829227714146, results /Workspace/Users/amr.ali@databricks.com/inspire_c47/walks/c47c_setup_launch_20261207T202341Z | 12/12 PASS |
| Picked use cases (session 1796675406462621738, Review rows by title; ids to follow from wizard) | #1 Flag Duplicate Sales Entries (Controls Testing), #2 Flag Unusual Sales Transactions (Anomaly Detection), #7 Coach Underperforming Franchises (Peer Benchmarking); no long history window | PICKED, builds PENDING |
| Wizard finding | /implement/context took >20 s on first open: wizard shows 'The use case did not load in time' (ImplementWizard.jsx:456 WIZARD_LOAD_TIMEOUT_MS 20000, :760); Try again needed | open |
| WS-DEPLOYWALK session (read only) | 179667240474257831 finished, bakehouse 17 days history | read only |
