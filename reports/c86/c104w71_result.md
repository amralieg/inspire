# c104w71 result (REQ-790, REQ-784)
Premise: both rows are already on origin/dev (REQ-790: ValueEditPanel.jsx shows the run currency as a label only, no selector in the value wizard; REQ-784: ValueBulkBar.jsx and BulkCalculateDialog.jsx, "Calculate value for N"). No code change needed; lines added/removed src 0/0, tests 0/0.
Fixture: schema c98_c104w71_src in the existing catalog on my-gcp with customers, products, orders, events (small neutral Delta tables).
Install: dry-run release v1.6.2-rc.8 of this branch, installing on scratch App inspire-c98-c104w71 (my-gcp).
WAITING install my-gcp finish install, start Discover on the fixture schema, then walk
