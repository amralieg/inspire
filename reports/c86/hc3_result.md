# hc3: C78-CI-FIXINSTALLTAG-REDS (REQ-1454, REQ-1458)

C78-CI-FIXINSTALLTAG-REDS ALREADY-ON-DEV dc3e8a4bb app/installer/test/test_starter.py (installer_1of1: test_the_data_catalogs_are_a_notebook_widget_not_a_constant_and_no_constant_reaches_the_install_steps, 1 passed on origin/dev e098fb28f)
C78-CI-FIXINSTALLTAG-REDS ALREADY-ON-DEV dc3e8a4bb app/frontend/test/ui/reqAud01dDiscoverReview.ui.test.mjs (frontend_37of64: 4 of 4 pass on origin/dev e098fb28f, including the monitor discover-row case)
C78-CI-FIXINSTALLTAG-REDS PASS 8ffe10b6f python_15of16 is fixed on branch scratch/c78_fixinstalltag2 (report wording); trial merge of that branch into origin/dev e098fb28f is conflict-free and reports_catalog_literal_test.py plus installer/test/test_release.py give 39 passed

Why: the installer and frontend reds were dev reds, not branch-caused. Commit dc3e8a4bb (fixture-only fixes, no assertion changed) cleared both after the branch was cut from older dev 216e52f09. No code change was needed, so no new test, no notebook regeneration, no live walk (NOT-WALKED: no UI or agent change).
Not worked on: merging scratch/c78_fixinstalltag2 into dev (coordinator's step); other CI shards.
Created assets (D-33): none.

DONE dc3e8a4bb
