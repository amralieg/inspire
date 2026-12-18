REQ-437 DUPLICATE scratch/c98_q437 92c9a45ed superseded by REQ-544 (five-step value dialog, ledger line 882); no code change, no live walk needed.
- Label part (Estimated -> Calculated after save): already on origin/dev, landed in a0a04d842 (agent: REQ-436 REQ-437 Calculate value step wizard) and pinned by decided test W4 in app/frontend/test/ui/valueWizard.ui.test.mjs ("box label changes from estimated to calculated"); label text comes from statusLabel() in app/frontend/src/lib/valueLabels.js.
- Save-step tick/inline-edit part: replaced by REQ-544. StepSave.jsx is read-only by design ("Numbers are edited on the earlier steps"; one tick per kind lives on the Kinds step), and decided test W3 asserts no checkbox in the Terms summary. Adding per-value ticks would break W3, which must not be edited.
- Nothing created on any workspace, so D-33 has nothing to delete.
DONE 92c9a45ed
