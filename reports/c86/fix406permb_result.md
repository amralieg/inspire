Build b34bd5f20 (fix/c86_fix406perm) on scratch App inspire-c86-fix406perm (my-gcp), served asset index-1JkSbkMt.js equals the build dist, App RUNNING, /api/defaults envSkipsSetupWizard true. Serverless walk run 130314192933704 (walk406.mjs, one locator fix: first summary), 1440x900 and 1280x800, shots in reports/c86/fix406permb_shots/. Earlier runs 578357094856727 and 421216724366079 failed on walk setup (schema not browsable; duplicate summary locator), not the product.
The run check 403 now carries `permissions`; Permission Required opens with Request access, Copy and GRANT SQL; closing it leaves the wizard on the Data step with Back enabled. Only 403 POST /api/run/check seen (expected), no other console errors or 4xx/5xx.
REQ-406 PASS run 130314192933704, both viewports, REQ-406_*.png: ticked sealed.orders+items, dialog titled Permission Required with Request access button
REQ-407 PASS run 130314192933704, both viewports, REQ-407_*.png: Advanced opened, Copy button and GRANT statements shown
REQ-408 FAIL run 130314192933704, both viewports, REQ-408_*.png: the dialog lists GRANT USE CATALOG, GRANT USE SCHEMA and two GRANT SELECT ON TABLE lines; the row expects schema-level grants only (new issue, High: permissions builder in app/backend/lib/ucReads.js emits table-level SELECT for the run check)
REQ-409 PASS run 130314192933704, both viewports, REQ-409_*.png: 403 body has permissions, dialog closed by its close button, wizard still open, Back enabled
REQ-1285 PASS run 130314192933704, both viewports, REQ-1285_*.png: 403 on run check, dialog opens, wizard usable
D-33 cleanup done: App inspire-c86-fix406perm (deleted), catalog c86_fix406_cat (force-dropped, gone), workspace folders inspire-c86-fix406perm and three walks_c86_fix406permb folders (deleted), no jobs. Grant added then dropped with the catalog: BROWSE to account users. Nothing denied.
NOT worked on: the schema-level grant fix for REQ-408.
DONE ade04cb76
