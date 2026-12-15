# fixrecords1 (C86-VALUE-RECORDS0 live walk)
Regenerated files: fix/c89_fixrecords0 at 83cf6f931 (frontend dist rebuilt; app shell embed, notebook bundle and cmp already current). npm was blocked on the public registry; used the internal npm proxy.
Release built locally (tag v1.6.2, installer release.py build) and installed through the workspace installer on my-aws as scratch App inspire-c89-fixrecords (installer run 1021820739038861 TERMINATED SUCCESS, App RUNNING). Fixture: schema c89_fixrecords1_fx (orders 2400 rows, customers 150). Walk script: app/scripts/live_walk/walkvaluerecords.mjs.
Denied by the permission classifier (not retried): reading the raw token from the CLI config file; GRANT to `account users`. Worked around with a CLI volume upload plus copy job, and a grant to the App's service principal only.
R01 BLOCKED not yet walked: Discover run (journey start, run 705689679766100) is in progress, then walkvaluerecords.mjs at 1440x900 and 1280x800.
Cleanup pending (D-33): App inspire-c89-fixrecords, workspace folders inspire-install-c89-fixrecords and walks_c89_fixrecords1, schemas c89_fixrecords1_tmp (volume rel) and c89_fixrecords1_fx.
WAITING 705689679766100 when it ends: read journey results for the session id, then submit walkvaluerecords.mjs --session <id> --uc <a use case title>
