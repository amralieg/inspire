# wk21 result (REQ-645)

Base: origin/dev f45dcc13f (contains 4ca26f988, febd13410). Build: dry-run v1.6.2-rc.9 from f45dcc13f, leak scan 0 hits, App zip sha256 16375bb4eea3.
Install: run 801446083395715 on my-gcp into the existing App inspire-c98-rc7 (no App created). Walk script app/scripts/live_walk/walk645.mjs taken from 9f8305e79 (v645r5).
Prior evidence read: h645 (REQ-645 fixed in code, wb27r2 walk PASS at d3e8b1a94 on my-aws, an ancestor of dev); no walk on a dev build at both viewports yet.

REQ-645 PENDING: installer run 801446083395715 started 19:35:54Z.

WAITING 801446083395715 my-gcp when the run is SUCCESS: databricks apps get inspire-c98-rc7 --profile my-gcp (RUNNING, App URL, service principal), confirm no job of that SP is running, compare served index-*.js hash with the build's, then submit_walk.py --profile my-gcp --app <URL> --base /Workspace/Users/amr.ali@databricks.com/walks walk645.mjs wk21 -- --app-sp <SP client id> --schema <catalog.schema> (also check the dialog text has no "cannot ask for access"), copy shots to reports/c86/shots/REQ-645_<viewport>.png, write the REQ-645 line, push.
