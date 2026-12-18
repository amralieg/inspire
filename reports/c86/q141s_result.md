# q141s result (REQ-141, Build wizard "Value at stake")

REQ-141 FIXED-ON-DEV origin/dev: the row's code is already on dev (no new fix needed). Commits: 1a6a6e12f (rc.1 squash), 4e54a9aed (zero-money publish), bce49b79e (default Money at stake is the rule's computed amount, wizard shows which was used), 8f1c844fb (money rule editor radio alignment and no right-side void at 1280x800 test). Ledger row still BUILDING: not walked live.
Live-proof build: dry-run release v1.6.2-rc.9-dry built from a repo state that contains 8f1c844fb (verified by merge-base), installed on my-uae as scratch App inspire-c98-q141, installer run 30610670433480.
To clean up after the walk (D-33): App inspire-c98-q141, the installer job and its workspace folder c98q141 on my-uae, and the schema the installer made in the existing catalog.
WAITING 30610670433480 my-uae when the installer run is SUCCESS: check the App inspire-c98-q141 serves the build, walk the ledger acceptance check for REQ-141 at 1440x900 and 1280x800 (screenshots, 0 console errors, no 4xx/5xx), then delete the App, job and schema (D-33) and end DONE <sha>
