# walkwiz1 result
Build: dev 216e52f09, release tag v1.6.2-rc.79 (local build). App inspire-c79-walkwiz1 on my-adp, https://inspire-c79-walkwiz1-7405617889454112.12.azure.databricksapps.com, installed through the workspace installer (installer run 779810055750980 SUCCESS, App RUNNING). Assets built offline from an earlier build plus fresh notebook files because the egress firewall blocks pypi.org; no job of the App's service principal ran before install (new App). Served asset hash check: pending in run 544238617435792 (row field "assets"; local build index asset names index-4nGcyykp.js / index-CJWa6a3o.js to compare).

REQ-038 WAITING walk run 544238617435792 (my-adp): wizard Data step, pick samples.bakehouse.sales_transactions, check plain copy sentence and no grant button, both viewports, shots REQ-038_desktop.png / REQ-038_laptop.png. Results in /Workspace/Users/amr.ali@databricks.com/walks_c79wiz1/req038_20261215T003300Z.
REQ-001 BLOCKED no session with use cases exists for this App: its schema is new and the shared _inspire schema holds 2 sessions with 0 use cases. Reading another builder's schema was refused (grant on inspire_c76_walkdev3 denied by the permission classifier; not retried). The Build wizard needs a discovered use case.
REQ-002 BLOCKED same reason as REQ-001.
REQ-003 BLOCKED same reason as REQ-001.
REQ-009 BLOCKED same reason as REQ-001.
REQ-054 BLOCKED needs an installed MVP App with a Save the scenario button; none can exist until a use case is discovered and built.
REQ-062 BLOCKED needs a built MVP and a rebuild; same chain.

Next step started: Discovery run launched by walk run 426936683876267 (journey.mjs --phase start, 3 tables of a scratch catalog, App service principal granted read on them). When it reaches a session with use cases, walk REQ-001/002/003/009 in the Build wizard (route #/implement/<use case>), then build an MVP for REQ-054 and REQ-062.

Issues: none found yet (no product FAIL). Process note, Low: deploy-inspire-full.sh on dev lacks the --tag argument release.py now requires (REQ-1081 fix not on dev), and the assets tar (354 MB) exceeds the 50 MB workspace import limit on my-adp, so the script cannot install there without chunked upload.

WAITING 544238617435792 read results.json from the folder above, record REQ-038 per viewport; then 426936683876267 for the session id, then walk the Build wizard rows.
