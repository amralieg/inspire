# hz30r2 result (REQ-AUD-12, REQ-AUD-14, REQ-AUD-15, REQ-AUD-16, REQ-AUD-17)
Setup: dev 77dfb9587 (branch scratch/c98_hz30), dry-run build v1.6.2-rc.9, installer run 104769090763154 SUCCESS on my-aws onto existing App inspire-c98-wb42 (RUNNING/ACTIVE), https://inspire-c98-wb42-7474654331476930.aws.databricksapps.com. Built asset: index-DCl4bUAC.js + index-BHxzpTyg.css.
SQL counts for session 1797669932848630747 (my-aws, _inspire.__inspire_usecases / __inspire_implement): 5 active use cases, 5 with docs_generated_at, 0 MVP builds. Expected effort saved = 5x6 + 0x80 + 5x16 = 110 h = 27500 USD.
REQ-AUD-14 NOT-WALKABLE Drive deck update (outward-facing shared file, no deck URL, ledger D-32); no product surface.
REQ-AUD-15 NOT-WALKABLE legal document edits, not product code; no product surface.
REQ-AUD-16 NOT-WALKABLE process rule in CLAUDE.md; proof: node --test backend/test/repoLedger.test.js at dev 77dfb9587: 4 pass, 0 fail (test "CLAUDE.md live-walk section makes the live walk the last step before handing to the owner").
REQ-AUD-17 NOT-WALKABLE process rule in CLAUDE.md; proof: same run, test "CLAUDE.md live-walk section states what an ETA means" passes.
REQ-AUD-12 FAIL (run 968605823305645, my-aws): walker bug, not product. #/start lists only the 5 newest runs, the walked run is older so its box was never found; #/review/<session> card showed "110 hours at $250 an hour" = SQL 5x6+0x80+5x16, 0 console errors, no 4xx/5xx. Fixed in 10636eb85 (walker clicks "Show N more runs"); re-walk submitted.
WAITING 637456962990046 my-aws read results.json under /Workspace/Users/amr.ali@databricks.com/c98wb42/walks/hz30r2_20261219T191248Z, record REQ-AUD-12 PASS/FAIL, D-33 cleanup (nothing created by this session), DONE
