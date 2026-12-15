# walkdevH2 result (REQ-431, REQ-506, REQ-634) DEV
Build: v1.6.2 on scratch App inspire-c86-walkdevh (my-uae), unchanged from walkdevH.
DISCOVER desktop PASS Discover session 1797366235602501609 ended "Completed with a warning": 6 use cases, 0 of 6 meet the Good bar; Monitor read by serverless run 777912640332835.
BLD-open laptop PASS Review, Build MVP on "Merge Duplicate Claim Records Before Payment" opens the wizard (run 56661726590412 and others, 0 console/4xx/5xx); shots BLD_laptop_*.
BLD-source-access laptop FAIL wizard step 2 blocks with "Permission Required: READ METADATA on source table claim" for the App; harness grant (READ METADATA on schema and table, USE CATALOG, schema USE/SELECT) run by me, then passed. Not a product fault (setup).
BLD-what desktop PASS step 2 "How will people use this use case?": ticked Dashboard and Alert, both aria-checked true; Alert needs a recipient email or Next stays blocked ("an alert needs at least one recipient email or notification destination", screenshot BLD_desktop_08 in run bd1); filled with the run owner's address.
BLD-schema desktop FAIL(setup) POST /api/inspire/implement/create-schema 403 for the walk SP (CREATE SCHEMA on the scratch catalog missing); granted CREATE SCHEMA, USE CATALOG to the walk SP; rerun (run bd3) passed that step, no 4xx.
REQ-431 BLOCKED not walked at 1280x800 beyond the wizard open; review/build/run screens and the rest of the 107-feature matrix not walked.
REQ-506 BLOCKED no generated App exists: Build MVP not launched (final Build click not reached; walk loop ended at wizard step 3 on my stuck-detector, a walk-script bug in walkdevh2_build.mjs that compares background text; fix: compare the dialog text).
REQ-634 BLOCKED same: no generated App, dashboard or alert exist; walk634.mjs --genapp not run.
Issues: none new at Critical or High. Low: Alert recipient is mandatory and blank by default, so a default "Dashboard and Alert" build cannot pass Next without typing an email (by design, REQ-634 brief did not expect it).
Grants made on my-uae (not reverted, harness only): App SP USE CATALOG, USE/SELECT/READ METADATA on amrali_acme.insurance; walk SP CREATE SCHEMA, USE CATALOG on amrali_acme.
Created and NOT deleted yet (D-33 pending, wizard may have created a schema only if Build was clicked: it was not): App inspire-c86-walkdevh, schema amrali_acme.c86_walkdevh_tmp, workspace folders inspire-install-c86-walkdevh, walks_devh, walks_devh2, /Workspace/Shared/inspire-c86-walkdevh. No MVP App, dashboard, alert or job was created.
Next: fix the stuck-detector (compare dialog text), run desktop --final 1 from wizard step 3 (Look, Build), wait for the MVP build, walk the generated App at both viewports, then D-33 cleanup.
WAITING bd3 time budget spent: rerun walkdevh2_build.mjs desktop --final 1 after the stuck-detector fix, then walk the generated App and clean up
