REQ-595a ALREADY-ON-DEV 3cf2a58aa (value sort, no value last), cf30261f7 (phone Sort by select), ce52326ee/48835c40d (Review opens on value a year, highest first); test app/frontend/test/req595Count.test.mjs: 8 pass, 0 fail on origin/dev febd13410; same test run against the tree before 3cf2a58aa: fail (compareNullsLast missing), so it is fail-first. UI tests req512SortHeaders and req595aPhoneSort also cover it (not run here, live walk NOT-WALKED).
No app change, no code commit. Removed nothing; created no App, job or alert.
DONE dbe0dee61
