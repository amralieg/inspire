# q1197 REQ-1197 (walk004b: REQ-004 Measure editor, REQ-022 MVP scope)
Step 1: origin/dev 5a64e1fb6 already carries the product fixes for both rows (REQ-004: 1e417f4e5 and req004MoneyFieldsVisible.ui.test.mjs; REQ-022: 2b91683c7, 2279474fc, 6288b868d, bdb28e583). REQ-1197 itself is a walk-only row; no product code change.
The Measure editor is a step of the Build MVP wizard (ImplementWizard), so both rows need a finished Discover run first.
Build v1.6.2-rc.9 dry-run release of origin/dev 5a64e1fb6, installer run 236579035168117 on my-aws, scratch App inspire-c98-q1197.
WAITING 236579035168117 my-aws check install SUCCESS, grant fixture tables, submit journey.mjs start --launch walk, then Build MVP walk for REQ-004 and REQ-022
