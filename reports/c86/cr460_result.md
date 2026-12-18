REQ-460 ON-DEV: fix b89ceae12 (uninstall dialog names the use cases sharing the App; agreeing uninstalls them too), fail-first test 30f576fe4 (committed before the fix), both ancestors of origin/dev 148f51493. Tests on that tip: backend/test/implementUninstallShared.test.js pass 2 fail 0 (agreed: one uninstall version per sharing use case; not agreed: only the asked one); frontend/test/ui/implementUninstallShared.ui.test.mjs pass 2 fail 0 (dialog names the sharing use case and confirming uninstalls both; unshared App has no warning); backend/test/noCompanyNames.test.js pass 11 fail 0.
No code change needed: no APP commit. Live walk NOT-WALKED (covered by the UI test above).
Note: GitHub rate-limited the fresh clone; repo seeded from a sibling clone at origin/dev 148f51493.
No apps, jobs, alerts, dashboards or Genie spaces created.
DONE 148f51493
