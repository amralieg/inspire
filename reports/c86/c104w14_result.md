c104w14 build: dry-run v1.6.2-rc.7 of origin/dev 17301a1fa (leak scan 0 hits), profile my-gcp, scratch App inspire-c98-c104w14, catalog amrali_wwi (existing, no catalog created)
installer job run 532637415479946 submitted 19:49Z; setup-wizard-skipped proof and all rows not yet walked
Created so far for D-33 cleanup: App inspire-c98-c104w14, workspace folder /Users/<me>/c98c104w14, installer job run 532637415479946
Row plan: REQ-0874 and REQ-0966 = schema-mode read grants on picked data catalogs (check SHOW GRANTS for the App SP on the installed build plus the Data step in the UI at 1440x900 and 1280x800); REQ-0850, REQ-0885, REQ-1018 ledger text is a coordination instruction with no product check, to be recorded as BLOCKED with that reason unless the walk finds one
WAITING 532637415479946 my-gcp when the installer run ends SUCCESS: confirm the App is RUNNING and the wizard is skipped, then walk the rows with submit_walk.py (--base /Workspace/...), then D-33 cleanup and DONE
