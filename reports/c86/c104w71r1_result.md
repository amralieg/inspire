# c104w71r1 result (REQ-790, REQ-784)
Premise: both rows are already on origin/dev (REQ-790: ValueEditPanel.jsx shows the run currency as a label only, no selector in the value wizard; REQ-784: ValueBulkBar.jsx and BulkCalculateDialog.jsx, "Calculate value for N"). No code change needed; lines added/removed src 0/0, tests 0/0.
Fixture: schema c98_c104w71_src in the existing catalog on my-gcp with customers, products, orders, events (small neutral Delta tables).
Install: dry-run release v1.6.2-rc.8 of this branch, installing on scratch App inspire-c98-c104w71 (my-gcp).
Continuation: installer run 216755069323924 (v1.6.2-rc.8, my-gcp) is still RUNNING after about 6 min; not a failure. Fixture schema and scratch App inspire-c98-c104w71 are the D-33 cleanup targets.
WAITING 216755069323924 my-gcp when the installer run succeeds: start Discover on schema c98_c104w71_src in the App, then walk REQ-790 and REQ-784 at 1440x900 and 1280x800; D-33 cleanup of the App and schema
