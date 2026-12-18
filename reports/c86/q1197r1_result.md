# q1197r1 (continues q1197) REQ-1197 (walk004b: REQ-004 Measure editor, REQ-022 MVP scope)
Step 1: origin/dev 5a64e1fb6 already carries the product fixes for both rows (REQ-004: 1e417f4e5 and req004MoneyFieldsVisible.ui.test.mjs; REQ-022: 2b91683c7, 2279474fc, 6288b868d, bdb28e583). REQ-1197 itself is a walk-only row; no product code change.
The Measure editor is a step of the Build MVP wizard (ImplementWizard), so both rows need a finished Discover run first.
Build v1.6.2-rc.9 dry-run release of origin/dev 5a64e1fb6, installer run 236579035168117 on my-aws, scratch App inspire-c98-q1197.
Install run 236579035168117 SUCCESS on my-aws (scratch App inspire-c98-q1197). Fixture schema granted to the App service principal (USE CATALOG, USE SCHEMA, SELECT, READ METADATA). Walk journey.mjs start --launch submitted as run 493629075685635; results are in the walks folder of the signed-in user, named q1197r1_20261218T130735Z.
WAITING 493629075685635 my-aws read results.json from the walks folder; if launch PASS and Discover finishes, submit the Build MVP walk for REQ-004 and REQ-022, then D-33 cleanup of App inspire-c98-q1197
