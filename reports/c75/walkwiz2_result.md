# walkwiz2 result
Base: scratch/c79_walkwiz1 (dev 216e52f09). Walkwiz1 run 544238617435792 failed on a walk-script bug, not a product bug: the Data step checkbox is labelled with the full table name (samples.bakehouse.sales_transactions), the script looked for "sales_transactions", so locator.evaluate timed out at 20 s; no console, page or 4xx/5xx errors, assets index-CJWa6a3o.js / index-DW2VG1eW.css. Script fixed (checkbox by full name; copy check tightened to the exact notice "copy the tables with CREATE TABLE ... AS SELECT", not loosened) in 71defb315. Closing grep: no other script in app/scripts/live_walk uses that checkbox name.
REQ-038 PASS desktop 1440x900, run 999248369250133 (my-adp), App inspire-c79-walkwiz1, assets index-CJWa6a3o.js + index-DW2VG1eW.css, clicked Start New Discovery, Business Name, Next, Choose, expand samples, expand bakehouse, ticked samples.bakehouse.sales_transactions; sample notice text present, 0 grant/Request buttons, 0 console/page/4xx-5xx errors; shot REQ-038_desktop.png in the run folder walks_c79wiz2/req038c_20261215T004809Z/shots, commit 71defb315
REQ-038 PASS laptop 1280x800, same run 999248369250133, shot REQ-038_laptop.png, same checks, commit 71defb315
REQ-001 BLOCKED Discover run 426936683876267 (my-adp) still RUNNING at 00:53Z, no session id yet
REQ-002 BLOCKED same
REQ-003 BLOCKED same
REQ-009 BLOCKED same
REQ-054 BLOCKED same (needs a built MVP)
REQ-062 BLOCKED same (needs a built MVP)
Note: the first resubmit (run 139041542961597) failed because submit_walk.py needs a /Workspace/Users/... base; not a product issue. The screenshots are scrolled past the sample notice; the notice and grant check are asserted on the page text, not visible in the shot.
WAITING 426936683876267 when it ends with use cases, read the session id from its results (walks_c79wiz1/journeystart_20261215T003310Z), then walk REQ-001/002/003/009 in the Build wizard (#/implement/<use case>) at 1440x900 and 1280x800 via walk616_wizard.mjs or rowwalk.mjs, then build an MVP for REQ-054 and REQ-062
