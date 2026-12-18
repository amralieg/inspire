REQ-1113 row: walkdocs2y docs walk failed at W05_links (table picker click timeout, deterministic). Root cause was the walk's table picking/Classify step, not the product Links step; fixed on dev after the row was filed (2026-12-15 00:06Z):
- 09052c2f5, 02521850d, 22b3898d0 (2026-12-16): journey refuses a one-table scope; Classify guard counts readable tables only (C90-W05-LINKS).
- d6558496c: Data step ticks only readable tables, use-case locators skip the Select-all header (C87-W03-PICK).
- 641e9a3d6 (2026-12-17): picked tables never excluded by the model; walk fails fast on a disabled Next and includes Excluded tables (C78-AUD03-W05-TECHTABLE).
Install: branch scratch/c98_q1113 = origin/dev c433ec946 built as v1.6.2-rc.9 (dry-run release, my-uae), App inspire-c98-q1113, installer run 517561976978737. Next: journey walk (W01-W05) at 1440x900 and 1280x800, then delete App/folder (D-33).
WAITING 517561976978737 my-uae when the installer run is SUCCESS, walk journey.mjs (submit_walk.py, --base /Workspace/..., q1113 -- --phase start) on inspire-c98-q1113 at 1440x900 and 1280x800, record W05_links row, delete the scratch App and folder
