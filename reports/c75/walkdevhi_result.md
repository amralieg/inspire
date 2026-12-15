# walkdevhi result (profile my-gcp)
BUILD origin/dev c7841cd1b (release built locally, tag v1.6.2-rc.90; assets reused from an installed v1.6.2 build with only app_shell swapped to the pinned file, because pypi.org is firewalled; npm via the Databricks proxy). No existing App was installed from a build containing c7841cd1b, so a fresh install: App inspire-c80-walkdevhi, https://inspire-c80-walkdevhi-8259555029405006.gcp.databricksapps.com, installer run 1059729296276089 SUCCESS, App RUNNING. walkdevhi2 must use another App.
SERVED assets index-CJWa6a3o.js, index-DW2VG1eW.css (served_assets.txt of walk run 839706682501129, results folder /Workspace/Users/amr.ali@databricks.com/walks/devhistart_20261215T102346Z).
WIZARD SKIPPED: journey --phase start (desktop 1440x900) went J01_home to M01_monitor, 12 rows PASS, no setup wizard, no console errors, no 4xx/5xx. Discover launched: session 179733034137488128, Discover run 399268611494605.
GRANTS (mine, none refused): walk SP CAN_USE on the App; USE CATALOG, USE SCHEMA, SELECT, READ_METADATA on the fixture schema to the App SP and the walk SP.
C70-CASEPLAN-400 BLOCKED needs a finished Discover (use cases to open Calculate value on): run 399268611494605 still RUNNING
C70-DOCS-WSLIST-404 BLOCKED needs a finished Discover session: same run
C66-DOCS-EXPORT404 BLOCKED needs a session with saved documents and a second Discover of the same business: same run, then a second Discover
C70-READREFUSAL-WORDING BLOCKED not walked: needs a catalog the walk user can browse but not read (journey --expect-refusal --show-all); not started within the 2400s budget
C72-VALUE-NODATA BLOCKED needs a finished Discover plus a use case whose tables are empty: same run
NOT WORKED ON: all five row walks at both viewports (1440x900 and 1280x800); no screenshots per row exist yet.
WAITING 399268611494605 when the Discover job ends SUCCESS: submit walkcaseplan400.mjs, walkvaluenodata.mjs, walkdocsexport404.mjs (--session 179733034137488128 --uc <title>) on my-gcp at both viewports against https://inspire-c80-walkdevhi-8259555029405006.gcp.databricksapps.com; for C70-DOCS-WSLIST-404 and C70-READREFUSAL-WORDING use journey_docs.mjs and journey.mjs --expect-refusal --show-all.
