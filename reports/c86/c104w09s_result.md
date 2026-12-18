# c104w09s result (REQ-1394, REQ-431, REQ-468, REQ-469, REQ-515)
Build: dry-run release v1.6.2-rc.1 of origin/dev d136a950c (rc_release.py --dry-run, never published). Profile my-aws, catalog amr_ali_cat, scratch App inspire-c98-c104w09s.
Created (D-33 cleanup list): App inspire-c98-c104w09s; installer job run 237239941920325; workspace folder /Users/<me>/c98c104w09s; the App's schema inside amr_ali_cat (name from installer_out); walk jobs and folders under /Workspace/Users/<me>/c98c104w09s/walks.
Local state: ~/c98w/c104w09s/it (rcset ~/rcset_c104w09s.json, release in it/work/v162rc1/release, state it/work/state.json).
Previous session c104w09 left no branch and no walk result (its probe walk on my-aws was not collected); nothing of it to reuse.
Next: when run 237239941920325 ends SUCCESS: read it/work/installer_out.txt (or the run output) for the App URL, check /api/defaults envSkipsSetupWizard=true (walkSetupSkipped.mjs), then walk each row at 1440x900 and 1280x800 via app/scripts/live_walk/submit_walk.py (--base /Workspace/Users/<me>/c98c104w09s/walks ... -- args), then D-33 cleanup.
WAITING 237239941920325 my-aws when the installer run ends SUCCESS: fetch the App URL, prove setup wizard skipped, submit the row walks, then D-33 cleanup
