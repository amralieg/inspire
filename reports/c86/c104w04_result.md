# c104w04 (REQ-277, REQ-285, REQ-288, REQ-290, REQ-298), live walk on my-aws

Build: dry-run release v1.6.2-rc.9 (tag dir v1.6.2-rc.9-dry) of origin/dev c0272a693, built with rc_release.py --dry-run (leak scan 0 hits, nothing published); assets tar sha256 dc60687d84b9a1a44cfa39343a10b038aa379e9657dea9dbfc7af7a38447eefd; app zip sha256 15eb52176ee3...
Install: workspace installer run 713302822564436 on my-aws, scratch App inspire-c98-c104w04, catalog amr_ali_cat_02 (existing, no catalog created), warehouse 7c313dcbcd3119c1, workspace folder c98c104w04 (release files uploaded there under the installer user's /Users folder).
Settings used (file is outside git): profile my-aws, scratch_app inspire-c98-c104w04, protected_apps [inspire-live-walk-sales], leak_scan dry-run rules, assets_cache kit cache.

Created so far (D-33 cleanup owed): App inspire-c98-c104w04 (once the installer creates it), installer job run 713302822564436, workspace folder c98c104w04.

Rows (none walked yet):
REQ-277 BLOCKED not walked yet: no UI surface; check on the installed build = the installed notebook is under 6,000,000 bytes and the Python suite is 0 failures on serverless.
REQ-285 BLOCKED not walked yet: needs a built entity-matching MVP; check = bulk "Mark done" changes status only, merge count unchanged.
REQ-288 BLOCKED not walked yet: check = Unmerge works from row and drawer; batch undo from Recent changes.
REQ-290 BLOCKED not walked yet: check = as-is rebuild of a published MVP publishes; all-zero chart gets a note.
REQ-298 BLOCKED not walked yet: no UI surface; check = installed notebook size margin (100 KB budget guard).

Next step for the successor: when run 713302822564436 ends SUCCESS, run walkSetupSkipped.mjs (envSkipsSetupWizard true) and smoke.mjs at 1440x900 and 1280x800 via submit_walk.py --profile my-aws --base /Workspace/Users/<user>/walks, then build a use case MVP (journey.mjs start/review, mvp.mjs) for REQ-285/288/290.

WAITING 713302822564436 my-aws when the installer run ends SUCCESS: verify the App is RUNNING (databricks apps get inspire-c98-c104w04), run walkSetupSkipped.mjs, then walk rows
