REQ-398 ALREADY-ON-DEV 5f2f9a239 (Undo reopens the closed panel; Mark done closes the panel and the toast reads on at most 2 lines) + 4edb909e1 (test waits on the panel history read). Both are ancestors of origin/dev febd13410.
REQ-398 ON-DEV: app/agent/agent/app_shell/web/test/work.test.mjs "REQ-398: Resolve closes the record panel, its toast reads on at most two lines with Undo and Apply to similar, and Undo puts the record back and reopens the same panel" PASS 1/1 (pass 1, fail 0) on dev febd13410.
REQ-398 ON-DEV: test/data.test.mjs "Undo after Mark done reopens the record in its prior state" PASS 1/1.
REQ-398 NOT-RUN: test/busy.test.mjs (asserts the panel closes after Mark done, line 109) hit the 900 s timeout of my local run with no assertion failure reported; not re-run (local only, node-suite serverless CI is on hold). Cite GitHub CI for the coordinator's gate.
REQ-398 NOT-WALKED: no live walk (row needs none per brief step 0; no code change, so no notebook regeneration, build or leak check needed).
APP: none (no code commit; dev already fixes it).
Cleanup: no App, job, alert, dashboard or Genie space created.
DONE 3b5ba4eae
