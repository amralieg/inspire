# c104w12 (REQ-599, REQ-619, REQ-654, REQ-665, REQ-762), live walk on my-aws

Build: dry-run release v1.6.2-rc.9 (work dir v1.6.2-rc.9-dry) of origin/dev c0272a693, rc_release.py --dry-run, leak scan 0 hits, nothing published; assets tar sha256 dc60687d84b9a1a44cfa39343a10b038aa379e9657dea9dbfc7af7a38447eefd.
Install: workspace installer run 605775397178997 on my-aws, scratch App inspire-c98-c104w12, existing catalog amr_ali_cat_02 (no catalog created), warehouse 7c313dcbcd3119c1, workspace folder c98c104w12 (settings file ~/rcset_c104w12.json, outside git).

Created (D-33 cleanup owed): App inspire-c98-c104w12, installer job run 605775397178997, workspace folder /Users/<me>/c98c104w12.

Rows (not walked yet; install still running):
REQ-599 BLOCKED not walked yet: check = new build defaults App auth to user (T-599-01), viewer without SELECT sees Request access.
REQ-619 BLOCKED not walked yet: check = 500+ use cases, every page loads, Report issue opens.
REQ-654 BLOCKED not walked yet: check = impossible Value at stake (e.g. $<n>B) never shows.
REQ-665 BLOCKED not walked yet: check = every Generate docs file downloads from wizard and use case page.
REQ-762 BLOCKED not walked yet: check = Match Use Cases route walked end to end; refused plan launch stays on Review.

WAITING 605775397178997 my-aws when the installer run ends SUCCESS: databricks apps get inspire-c98-c104w12 (RUNNING), run walkSetupSkipped.mjs (envSkipsSetupWizard true) and smoke.mjs at 1440x900 and 1280x800 via submit_walk.py --profile my-aws --base /Workspace/Users/<user>/walks, then walk each row above; commit and push after each row; finish with D-33 cleanup.
