# cr0981 result

REQ-0981 NOT-A-CODE-ROW: the row is a one-off operational request ("open any deployed version of inspire", answered by opening an installed App on the scratch workspace), not a product behaviour. Evidence on origin/dev febd13410: `git log origin/dev --grep REQ-0981` returns no commit; `grep -rIn 0981` over app/ (excluding dist and node_modules) matches only the ledger row (app/docs/requirements/ledger.md:1285, state DONE, "not in RC2 scope"). No code path, no named test, so no fix site and no fail-first test can exist without inventing a feature.
APP n/a (no code commit; nothing to merge)
NOT-WALKED: no UI or agent change; no App, job, alert, dashboard or Genie space created (D-33: none to delete).
Not done: an in-product "open another deployed version" feature (for example a version picker) was never specified; it needs a spec from the coordinator before any build.
noCompanyNames.test.js run on this branch: see commit; no code touched.
DONE 7c28d3959
