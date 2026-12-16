M1 PASS fix/c90_acceptguard1 (C90-ACCEPT-DOUBLE) merged; c35Accept.test.js passes on merged tree (11 pass across c35Accept, d00DocsSave, c38d02DataAccess run)
M2 PASS fix/c89_fix593refusal (C87-593A-REFUSAL) merged, dist conflicts taken from dev then regenerated; r593DataGrid.ui.test.mjs 14 pass, c38d02DataAccess passes
M3 PASS fix/c86_walk620f (C86-DOCSAVE-FOLDER) merged, journey_docs.mjs conflict resolved keeping both imports; d00DocsSave.test.js and walkFolderGrant.test.mjs pass
M4 PASS fix/c93_fixgenrows1c (C93-GENAPP-ROWS0) merged; walk634, openScreen tests pass (31 pass with walkFolderGrant)
CHK PASS premerge-check.sh 13/13 pass; both notebooks cmp-identical, 5900963 bytes, cells ast.parse OK; bundle diff empty; embed write then check OK; npm run build OK
NOTE intermediate merge commits 1-3 carried reports/ files from the fix branches; the final tree and merge SHA hold none (premerge-check passes). No workspace assets created, nothing to clean up.
TAKE merge SHA f3ba17da7136a1ed1a81c2bdf095222f28ebfcb4
DONE f3ba17da7136a1ed1a81c2bdf095222f28ebfcb4
