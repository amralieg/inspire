# wk30 (REQ-512d)
Build: dry-run v1.6.2-rc.9 from dev f45dcc13f (leak scan 0 hits), installer run 953983873825728 SUCCESS on my-gcp, App inspire-c98-wdreq214 RUNNING (updated in place; no App created or deleted).
Walk fix (walk script only, product unchanged): walk512d.mjs started on the landing page and clicked a Review tab that the demo already opens on; it now clicks Get Started and the Review tab only if the run box is absent. Failed runs before the fix: 564224161193877, 642297501409761, 996948545351975 (walk script, not product).
REQ-512d PASS build f45dcc13f App https://inspire-c98-wdreq214-8259555029405006.gcp.databricksapps.com hash index-Cvo2vtHT.js=index-Cvo2vtHT.js viewports 1440x900,1280x800 shots reports/c86/shots/REQ-512d_1440x900.png,reports/c86/shots/REQ-512d_1280x800.png (walk run 524450484587801 on my-gcp; clicked Get Started, Open the demo; Review shows run name Retail and supply chain and total value box, no Build next; 0 console errors, 0 4xx/5xx)
Not done: the run-total value ($26.2M) is a showcase fixture, not compared with SQL. Created assets: none besides the installed release; walk jobs are serverless one-off runs.
DONE 5b0264617
