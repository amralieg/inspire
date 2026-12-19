# c104w91 (REQ-512b, REQ-512d, REQ-512f)
Code check on origin/dev aa1381c5c (no code change needed; earlier builders' findings re-verified against dev):
- REQ-512b: wording superseded by 512c/512d/512e (boxes right of name, A6 buttons beside name). Surviving parts on dev: pencil rename (UseCaseNameEditor.jsx, UseCaseRow.jsx), run total value (data-run-total-value, RunHeader.jsx). Test c43ReviewRowLayout.ui.test.mjs.
- REQ-512d: dev 55e7791a5, test c47ReviewLayout.ui.test.mjs (no Build next on Review).
- REQ-512f: dev c87e125c4, a15f63c7a, ba3b2c3f8, 2a5410706 (Docs column sorts docs-made rows first), tests c38d02Results/c28Dialog.
Walk scripts added: walk512b.mjs, walk512d.mjs, walk512f.mjs (commit 682fd134d, src 0 / tests +~70 lines, removed 0).
Fixture: schema amrali_wwi.c98_c104w91_src with customers(120), products(60), orders(200), events(180), column comments, on my-gcp.
Build: dry-run v1.6.2-rc.9 from aa1381c5c (leak scan 0 hits). Installer run 179022145692947 on my-gcp, App inspire-c98-c104w91, workspace folder c98c104w91.
WAITING 179022145692947 my-gcp when the installer run is SUCCESS: confirm wizard skipped, find the App URL, submit journey.mjs --phase start --tables amrali_wwi.c98_c104w91_src.customers,orders,products,events on the App, write WAITING for the discovery run, then walk512b/d/f at 1440x900 and 1280x800, then D-33 cleanup (App, installer job, folder c98c104w91, schema c98_c104w91_src)
