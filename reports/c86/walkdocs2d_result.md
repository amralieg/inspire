# walkdocs2d result (C66-DOCS-EXPORT404, High)
Build: origin/dev c048bab06 (agent v1.6.2, stamped rc.9), installed through the workspace installer (job run 688866669504771 SUCCESS) as scratch App inspire-c86-walkdocs2d on my-adp.
INSTALL PASS /api/defaults envSkipsSetupWizard true (probe run 95878004004046); served asset index-B89Kfxt_.js equals the local build.
DISCOVER-TWICE BLOCKED walk journey.mjs (runs 734169754944561, 459909471039444, 861272651491457): W03 Data step, schema loyalty expands but no table rows or checkboxes render under it (even with a 120 s wait), so Discover never launched; no run id exists. First attempt failed because the App service principal could not read the fixture catalog; I granted and later revoked read on it.
DOCS-EXPORT BLOCKED no second run, so Docs of both runs and Excel/PDF exports were not tested. No fix: nothing reproduced. Code note: _discover_clean_output (inspire_lib.py) already keeps docs_<sid> on a same-business Discover; unverified live.
Next: in W03 find why tables do not list (walk locator vs app), or launch Discover through the API, twice with the same business name, then journey_docs.mjs per run.
## Cleanup (D-33)
Deleted: App inspire-c86-walkdocs2d; workspace folders inspire_install_c86walkdocs2d, walks_docs2d, /Workspace/Shared/inspire-ai/apps/inspire-c86-walkdocs2d (delete attempts above; a missing folder means it was already gone). Revoked the catalog grant. No jobs, Genie spaces, dashboards or alerts created (one-time runs only).
BLOCKED W03 table list never rendered, Discover not launched
