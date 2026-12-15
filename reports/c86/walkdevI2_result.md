# walkdevI2 result (C67-START-SYNC-ROUTES, C70-DOCSINFO-REQ806)
Build: origin/dev c048bab069 (release v1.6.2-rc.1 reused from walkdevI, same dev HEAD), installed by the workspace installer (run 397364607621125 SUCCESS; the first run failed because manifest.json was not next to the installer, my staging error, not a product fault) as scratch App inspire-c87-walkdevi2 on my-adp. Served bundle on the home page: index-B89Kfxt_.js. The walk landed on the home page with no setup wizard; the explicit /api/defaults check is part of the C70 walk (not yet run).
Walk 1 (run 1073887458152776) FAILED at W03: the App service principal could not read the scratch schema ("go/inspire cannot read this yet"); my missing grant, fixed (USE_SCHEMA, SELECT), not a product fault.
C67-START-SYNC-ROUTES 1440x900 PASS (carried over from walkdevI, run 587410563559940)
C67-START-SYNC-ROUTES 1280x800 WAITING walk run 653804802790154 (journey start, laptop, plan merge, 10 neutral water-utility tables, wizard W01..W09 then Discover launch); results land in the walkdevI2 folder of the run owner's workspace home
C70-DOCSINFO-REQ806 both viewports WAITING: the App's shared database lists 10 runs and 71 use cases in total, none over 25; it needs the Discover run launched by walk 653804802790154 to finish (over 5 min), then the C70 Review walk on it.
No issue lines raised (no product FAIL).
Not worked on: C66, other REQ rows, product code, dev/main.
## Kept for the next walk (D-33), my-adp
App inspire-c87-walkdevi2; the Discover run launched by walk 653804802790154; scratch schema c86_walkdevi2_tmp (volume rel); workspace folders inspire-install-c86-walkdevi2 and walkdevI2; grants to the App service principal and the walk identity (catalog USE_CATALOG, BROWSE; schema USE_SCHEMA, SELECT). No jobs, Genie spaces, dashboards or alerts created.
WAITING 653804802790154 when TERMINATED fetch its results, take the session id from results.json meta, wait for the Discover run to finish, then run journey --phase review and walkc70docsinfo at both viewports and delete the kept assets
